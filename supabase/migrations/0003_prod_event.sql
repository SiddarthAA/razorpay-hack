-- 0003: real event details, user-scoped write policies, wipe to 0 users.

alter table events add column if not exists description text;
alter table events add column if not exists price_paise bigint;
alter table events add column if not exists host text;

update events set
  name        = 'World''s Largest Hermes Buildathon | Bangalore',
  venue       = 'Razorpay HQ · Bengaluru',
  starts_at   = '2026-07-12T10:00:00+05:30',
  ends_at     = '2026-07-12T18:00:00+05:30',
  price_paise = 19900,
  host        = 'GrowthX · Kshitij Kapoor & team',
  description = 'GrowthX presents the World''s Largest Hermes Buildathon. $750K credits, 5 countries, 10 cities. An 8-hour buildathon for serious builders — AI-first engineers, founders, product leads, and operators. Hosted at Razorpay HQ.'
where join_code = 'HERMES';

-- user-scoped write policies (reads already covered by RLS)
drop policy if exists "update my matches" on matches;
create policy "update my matches" on matches for update using (a_profile = auth.uid());

drop policy if exists "insert my transactions" on transactions;
create policy "insert my transactions" on transactions for insert with check (from_profile = auth.uid());

drop policy if exists "update my transactions" on transactions;
create policy "update my transactions" on transactions for update using (from_profile = auth.uid() or to_profile = auth.uid());

-- wipe the event to 0 users so we onboard on the go.
-- deleting the seeded profiles cascades their memberships/matches/connections.
delete from profiles where id::text like 'a0000000-0000-4000-8000-%';
delete from event_members where event_id = 'e0000000-0000-4000-8000-0000000000ff';
delete from matches       where event_id = 'e0000000-0000-4000-8000-0000000000ff';
delete from connections   where event_id = 'e0000000-0000-4000-8000-0000000000ff';
delete from transactions  where event_id = 'e0000000-0000-4000-8000-0000000000ff';
