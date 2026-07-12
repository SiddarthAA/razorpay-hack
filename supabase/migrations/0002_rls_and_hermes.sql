-- 0002: fix RLS recursion, drop demo event, seed the Hermes Buildathon event.

-- store scraped / LLM-derived profile data
alter table profiles add column if not exists enrichment jsonb;

-- SECURITY DEFINER helpers bypass RLS -> no recursion in policies
create or replace function public.is_member_of(evt uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (select 1 from public.event_members where event_id = evt and profile_id = auth.uid());
$$;

create or replace function public.shares_event_with(other uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.event_members me
    join public.event_members them on me.event_id = them.event_id
    where me.profile_id = auth.uid() and them.profile_id = other
  );
$$;

-- rewrite the recursive policies to use the helpers
drop policy if exists "read own or co-member profiles" on profiles;
create policy "read own or co-member profiles" on profiles for select
  using (id = auth.uid() or public.shares_event_with(id));

drop policy if exists "read members of my events" on event_members;
create policy "read members of my events" on event_members for select
  using (public.is_member_of(event_id));

drop policy if exists "read events i'm in" on events;
create policy "read events i'm in" on events for select
  using (public.is_member_of(id));

-- drop the demo event (cascades its memberships)
delete from events where join_code = 'BLR2026';

-- seed the real event
insert into events (id, name, join_code, venue, starts_at, ends_at) values
  ('e0000000-0000-4000-8000-0000000000ff',
   'World''s Largest Hermes Buildathon | Bangalore', 'HERMES',
   'Razorpay HQ · Bengaluru', '2026-07-12T10:00:00+05:30', '2026-07-12T18:00:00+05:30')
on conflict (id) do update set name = excluded.name, venue = excluded.venue,
  starts_at = excluded.starts_at, ends_at = excluded.ends_at;

-- keep the seeded attendee profiles but move them into the Hermes event so the
-- room + matchmaker have people to work with (these are real rows, not demo mode)
insert into event_members (event_id, profile_id, online)
select 'e0000000-0000-4000-8000-0000000000ff', id, true from profiles
where id::text like 'a0000000-0000-4000-8000-%'
on conflict (event_id, profile_id) do nothing;
