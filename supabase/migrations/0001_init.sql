-- Razor — multitenant schema (v0.2). Idempotent. Run in Supabase SQL editor
-- or via `supabase db push`. Events are tenants; users join via a code.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tables
create table if not exists events (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  join_code  text unique not null,
  venue      text,
  starts_at  timestamptz,
  ends_at    timestamptz,
  created_by uuid,
  created_at timestamptz default now()
);

-- One profile per person. id = auth.users.id for real users; seeded attendees
-- use random ids (no hard FK so we can seed the room).
create table if not exists profiles (
  id           uuid primary key default gen_random_uuid(),
  full_name    text not null default 'New attendee',
  headline     text default '',
  bio          text default '',
  avatar_url   text,
  company      text,
  role         text,
  location     text,
  persona      text default 'other' check (persona in ('founder','freelancer','investor','engineer','designer','student','other')),
  github_url   text,
  linkedin_url text,
  twitter_url  text,
  offers       text[] default '{}',
  wants        text[] default '{}',
  interests    text[] default '{}',
  intent       text default '',
  onboarded    boolean default false,
  created_at   timestamptz default now()
);

-- Membership = the multitenancy join. Presence/discoverability are per-event.
create table if not exists event_members (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid not null references events(id) on delete cascade,
  profile_id   uuid not null references profiles(id) on delete cascade,
  online       boolean default true,
  discoverable boolean default true,
  joined_at    timestamptz default now(),
  unique (event_id, profile_id)
);

create table if not exists matches (
  id               uuid primary key default gen_random_uuid(),
  event_id         uuid not null references events(id) on delete cascade,
  a_profile        uuid not null references profiles(id) on delete cascade,
  b_profile        uuid not null references profiles(id) on delete cascade,
  score            int check (score between 0 and 100),
  rationale        text,
  suggested_action jsonb,
  status           text default 'pending' check (status in ('pending','approved','declined')),
  created_at       timestamptz default now()
);

create table if not exists connections (
  id               uuid primary key default gen_random_uuid(),
  event_id         uuid not null references events(id) on delete cascade,
  profile_id       uuid not null references profiles(id) on delete cascade,
  other_profile_id uuid not null references profiles(id) on delete cascade,
  note             text,
  created_at       timestamptz default now(),
  unique (event_id, profile_id, other_profile_id)
);

create table if not exists transactions (
  id           uuid primary key default gen_random_uuid(),
  event_id     uuid not null references events(id) on delete cascade,
  from_profile uuid not null references profiles(id) on delete cascade,
  to_profile   uuid not null references profiles(id) on delete cascade,
  amount_paise bigint not null,
  description  text,
  razorpay_ref text,
  status       text default 'pending' check (status in ('pending','captured','refunded','failed')),
  created_at   timestamptz default now()
);

create table if not exists settings (
  profile_id               uuid primary key references profiles(id) on delete cascade,
  auto_approve             boolean default false,
  auto_approve_limit_paise bigint default 200000,
  spend_limit_paise        bigint default 1000000
);

create index if not exists idx_members_event on event_members(event_id);
create index if not exists idx_members_profile on event_members(profile_id);

-- ---------------------------------------------------------------- auth glue
-- Auto-create a profile + settings row when a user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)))
  on conflict (id) do nothing;
  insert into public.settings (profile_id) values (new.id) on conflict do nothing;
  return new;
end; $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

-- Join an event by code (SECURITY DEFINER so it bypasses RLS safely).
create or replace function public.join_event(p_code text)
returns events language plpgsql security definer set search_path = public as $$
declare ev events;
begin
  select * into ev from events where upper(join_code) = upper(trim(p_code)) limit 1;
  if ev.id is null then raise exception 'Invalid event code'; end if;
  insert into event_members (event_id, profile_id, online)
  values (ev.id, auth.uid(), true)
  on conflict (event_id, profile_id) do update set online = true;
  return ev;
end; $$;

-- ---------------------------------------------------------------- RLS
alter table events        enable row level security;
alter table profiles      enable row level security;
alter table event_members enable row level security;
alter table matches       enable row level security;
alter table connections   enable row level security;
alter table transactions  enable row level security;
alter table settings      enable row level security;

drop policy if exists "read own or co-member profiles" on profiles;
create policy "read own or co-member profiles" on profiles for select using (
  id = auth.uid() or exists (
    select 1 from event_members m1
    join event_members m2 on m1.event_id = m2.event_id
    where m1.profile_id = auth.uid() and m2.profile_id = profiles.id
  )
);
drop policy if exists "update own profile" on profiles;
create policy "update own profile" on profiles for update using (id = auth.uid());
drop policy if exists "insert own profile" on profiles;
create policy "insert own profile" on profiles for insert with check (id = auth.uid());

drop policy if exists "read events i'm in" on events;
create policy "read events i'm in" on events for select using (
  exists (select 1 from event_members m where m.event_id = events.id and m.profile_id = auth.uid())
);

drop policy if exists "read members of my events" on event_members;
create policy "read members of my events" on event_members for select using (
  exists (select 1 from event_members m where m.event_id = event_members.event_id and m.profile_id = auth.uid())
);
drop policy if exists "manage own membership" on event_members;
create policy "manage own membership" on event_members for all
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

drop policy if exists "own settings" on settings;
create policy "own settings" on settings for all
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

drop policy if exists "my matches" on matches;
create policy "my matches" on matches for select using (a_profile = auth.uid() or b_profile = auth.uid());
drop policy if exists "my connections" on connections;
create policy "my connections" on connections for all
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());
drop policy if exists "my transactions" on transactions;
create policy "my transactions" on transactions for select using (from_profile = auth.uid() or to_profile = auth.uid());

-- ---------------------------------------------------------------- seed
-- Demo event + a room full of attendees so a freshly-joined user sees content.
insert into events (id, name, join_code, venue, starts_at, ends_at) values
  ('e0000000-0000-4000-8000-000000000001', 'BLR Tech Summit 2026', 'BLR2026',
   'KTPO, Whitefield · Bengaluru', '2026-07-12T09:00:00+05:30', '2026-07-12T18:00:00+05:30')
on conflict (id) do nothing;

insert into profiles (id, full_name, headline, bio, company, role, location, persona, github_url, linkedin_url, offers, wants, interests, intent, onboarded) values
 ('a0000000-0000-4000-8000-000000000001','Ria Menon','Sells n8n & Make automations for ops teams','I set up no-code automations that save teams 20+ hrs/week.','FlowForge','Automation consultant','Bengaluru','freelancer','https://github.com/riamenon','https://linkedin.com/in/riamenon','{"n8n automations","workflow audits"}','{"SaaS clients","a technical cofounder"}','{"no-code","ops","ai"}','Land 3 new automation retainers.',true),
 ('a0000000-0000-4000-8000-000000000002','Arjun Rao','Seed investor @ Kettle Capital','Writing seed cheques into devtools & AI infra.','Kettle Capital','Partner','Mumbai','investor',null,'https://linkedin.com/in/arjunrao','{"seed capital","GTM intros"}','{"AI infra founders","devtools startups"}','{"devtools","ai-infra"}','Meet 5 pre-seed founders.',true),
 ('a0000000-0000-4000-8000-000000000003','Neha Kapoor','Product designer, ex-Razorpay','I design fintech products people trust.','Freelance','Product Designer','Bengaluru','designer',null,'https://linkedin.com/in/nehakapoor','{"product design","checkout UX"}','{"founding-designer role","equity gigs"}','{"fintech","design-systems"}','Find a founding-designer opportunity.',true),
 ('a0000000-0000-4000-8000-000000000004','Vikram Shetty','Backend engineer, distributed systems','Scaled payments at 10k TPS.','StreamPay','Staff Engineer','Hyderabad','engineer','https://github.com/vikramshetty',null,'{"backend architecture","scaling advice"}','{"a founder to build with"}','{"distributed-systems","payments"}','Find a cofounder.',true),
 ('a0000000-0000-4000-8000-000000000005','Ananya Iyer','Founder @ LeadLoop (AI SDR)','Building an AI sales-dev-rep. Hiring + raising.','LeadLoop','CEO','Bengaluru','founder',null,'https://linkedin.com/in/ananyaiyer','{"SaaS GTM playbook"}','{"Series A intros","senior React engineer"}','{"ai-sales","gtm"}','Meet Series A investors.',true),
 ('a0000000-0000-4000-8000-000000000006','Karthik Nair','Indie hacker · Chrome extensions','$8k MRR across 3 extensions.','Solo','Indie founder','Kochi','founder','https://github.com/karthiknair',null,'{"distribution advice","SEO"}','{"a marketing cofounder"}','{"indie-hacking","growth"}','Find distribution partnerships.',true),
 ('a0000000-0000-4000-8000-000000000007','Priya Deshmukh','DevRel @ VectorDB Inc','I help devs build with vector search.','VectorDB Inc','Head of DevRel','Pune','other',null,'https://linkedin.com/in/priyadeshmukh','{"community reach","RAG advice"}','{"AI startups to feature"}','{"rag","devrel"}','Find AI apps to spotlight.',true),
 ('a0000000-0000-4000-8000-000000000008','Rahul Verma','Freelance React/Next.js dev','Ship polished frontends fast.','Freelance','Frontend Engineer','Delhi','freelancer','https://github.com/rahulverma',null,'{"React/Next.js dev","perf audits"}','{"contract work"}','{"react","frontend"}','Book my next 2 contracts.',true),
 ('a0000000-0000-4000-8000-000000000009','Meera Krishnan','Growth marketer for B2B SaaS','Took 2 startups from 0 to 1Cr ARR.','Freelance','Growth Lead','Bengaluru','other',null,'https://linkedin.com/in/meerak','{"growth strategy","paid ads"}','{"SaaS founders"}','{"growth","b2b"}','Meet founders who need growth.',true),
 ('a0000000-0000-4000-8000-00000000000a','Sana Sheikh','Founder @ PayKit (payments API)','Developer-first payments orchestration.','PayKit','CEO','Bengaluru','founder','https://github.com/sanasheikh','https://linkedin.com/in/sanasheikh','{"payments API credits"}','{"seed investors","design partners"}','{"payments","fintech"}','Close my seed round.',true)
on conflict (id) do nothing;

insert into event_members (event_id, profile_id, online)
select 'e0000000-0000-4000-8000-000000000001', id, true from profiles
where id::text like 'a0000000-0000-4000-8000-%'
on conflict (event_id, profile_id) do nothing;
