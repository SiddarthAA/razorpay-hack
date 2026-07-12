-- Razor — Supabase schema (v0.1). Run in the Supabase SQL editor.
-- Demo mode ignores this; wire the API routes to these tables in v0.2.

create type persona as enum ('founder','freelancer','investor','engineer','designer','student','other');
create type match_status as enum ('pending','approved','declined');
create type txn_status as enum ('pending','captured','refunded','failed');

create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name    text not null,
  headline     text default '',
  bio          text default '',
  avatar_url   text,
  company      text,
  role         text,
  location     text,
  persona      persona default 'other',
  github_url   text,
  linkedin_url text,
  twitter_url  text,
  offers       text[] default '{}',
  wants        text[] default '{}',
  interests    text[] default '{}',
  intent       text default '',
  onboarded    boolean default false,
  online       boolean default false,
  created_at   timestamptz default now()
);

create table if not exists events (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  venue      text,
  starts_at  timestamptz,
  ends_at    timestamptz
);

create table if not exists matches (
  id               uuid primary key default gen_random_uuid(),
  event_id         uuid references events(id) on delete cascade,
  a_profile        uuid references profiles(id) on delete cascade,
  b_profile        uuid references profiles(id) on delete cascade,
  score            int check (score between 0 and 100),
  rationale        text,
  suggested_action jsonb,
  status           match_status default 'pending',
  created_at       timestamptz default now()
);

create table if not exists connections (
  id               uuid primary key default gen_random_uuid(),
  profile_id       uuid references profiles(id) on delete cascade,
  other_profile_id uuid references profiles(id) on delete cascade,
  note             text,
  created_at       timestamptz default now(),
  unique (profile_id, other_profile_id)
);

create table if not exists transactions (
  id            uuid primary key default gen_random_uuid(),
  from_profile  uuid references profiles(id) on delete cascade,
  to_profile    uuid references profiles(id) on delete cascade,
  amount_paise  bigint not null,
  description   text,
  razorpay_ref  text,
  status        txn_status default 'pending',
  created_at    timestamptz default now()
);

create table if not exists settings (
  profile_id             uuid primary key references profiles(id) on delete cascade,
  auto_approve           boolean default false,
  auto_approve_limit_paise bigint default 200000,
  spend_limit_paise      bigint default 1000000,
  discoverable           boolean default true
);

-- Row Level Security
alter table profiles enable row level security;
alter table settings enable row level security;
alter table connections enable row level security;
alter table transactions enable row level security;
alter table matches enable row level security;

-- Anyone authed can read discoverable profiles (the room); write only your own.
create policy "read discoverable profiles" on profiles for select using (onboarded and discoverable or id = auth.uid());
create policy "insert own profile" on profiles for insert with check (id = auth.uid());
create policy "update own profile" on profiles for update using (id = auth.uid());

create policy "own settings" on settings for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "own connections" on connections for all using (profile_id = auth.uid()) with check (profile_id = auth.uid());
create policy "own matches" on matches for select using (a_profile = auth.uid() or b_profile = auth.uid());
create policy "own transactions" on transactions for select using (from_profile = auth.uid() or to_profile = auth.uid());
