# Razor — Agent PRDs (next-session work)

Three parallel workstreams to take Razor from "auth + multitenant scaffold on demo data" to "fully live multitenant app." Each has its own PRD:

- [`backend.md`](./backend.md) — wire every API route to Supabase (per-event, RLS-safe), Hermes matching.
- [`frontend.md`](./frontend.md) — auth UX polish, onboarded-gating, real-data states, room/connections/settings polish.
- [`logic.md`](./logic.md) — QA / logic checks: RLS, multitenancy isolation, auth flows, edge cases, e2e.

## Where things stand (v0.2)

**Done**
- Multitenant Postgres schema applied to the live Supabase project (`events`, `profiles`, `event_members`, `matches`, `connections`, `transactions`, `settings` + RLS + `handle_new_user` trigger + `join_event(code)` RPC). Seed event `BLR2026` with 10 attendees. Migration: `supabase/migrations/0001_init.sql`.
- Supabase auth plumbing: `src/lib/supabase/{index,client,server,middleware}.ts`, route-gating in `src/proxy.ts`, `/auth/callback`, `/auth/signout`.
- Routing: `/` landing+login, `/onboarding` (with **event code** → `join_event`), `/room` (the old overview), `/connections`, `/settings`.
- Graceful **demo mode**: with no `NEXT_PUBLIC_SUPABASE_ANON_KEY` the app runs on in-memory seed data (`src/lib/data.ts`) and skips auth. Adding the key flips everything to real.

**Stubbed / not yet real**
- Every `/api/*` route still reads/writes `src/lib/data.ts` (in-memory), NOT Supabase. → **backend agent**.
- Matches are seeded, not generated. Hermes `ingest`/`matches` is a stub. → **backend agent**.
- No onboarded-gating (a signed-in but non-onboarded user can reach `/room`). → **frontend + backend**.
- Auth flow untested end-to-end against live Supabase (needs anon key set). → **logic agent**.

## Required inputs before next session
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` in `.env.local` (and Vercel).
- In Supabase Auth settings: enable Email provider; for a fast demo, turn **off** "Confirm email".
