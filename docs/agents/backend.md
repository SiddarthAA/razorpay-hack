# PRD — Backend Agent

**Mission:** Replace the in-memory demo data layer with real, per-event, RLS-safe Supabase queries, and wire Hermes matching. When done, every API route returns data scoped to the signed-in user's event.

## Context
- Schema + RLS are already live (`supabase/migrations/0001_init.sql`). Tables: `events, profiles, event_members, matches, connections, transactions, settings`.
- Server Supabase client: `import { createClient, getUser } from "@/lib/supabase/server"` (returns `null` in demo mode).
- Keep the **demo fallback**: if `createClient()` is null, fall back to `src/lib/data.ts`. This is the established pattern (see `src/app/api/events/join/route.ts`).

## Tasks
1. **Current user + event resolution.** Add a helper `getSessionContext()` returning `{ user, profile, eventId }` — the user's active `event_members` row (most recent). Reuse across routes.
2. **Rewire each route** (real path + demo fallback):
   - `GET /api/me` → `profiles` + `settings` for `auth.uid()`.
   - `PUT /api/me` → update own `profiles` row.
   - `PUT /api/settings` → upsert own `settings`.
   - `POST /api/onboarding` → update own profile (`onboarded=true`); event join already handled by `/api/events/join`.
   - `GET /api/attendees?q=` → `profiles` joined via `event_members` for the caller's event, minus self; server-side text filter.
   - `GET /api/stats` → event row + counts (`event_members`, `connections`, captured `transactions`, GMV).
   - `GET/POST /api/matches`, `GET /api/connections`, `GET/POST /api/transactions` → real tables, scoped by `event_id` + `auth.uid()`. Approving a match inserts a `connections` row.
3. **Hermes matching** (`src/lib/hermes.ts`): implement `ingest(eventId, profiles)` and `getMatches(eventId, profileId)` against the real service when `HERMES_BASE_URL` is set; add `POST /api/matches/generate` that ingests the event's profiles and upserts returned matches into `matches`. Until Hermes exists, keep a deterministic local matcher (optionally Anthropic-powered) as fallback.
4. **Transactions → Razorpay**: `POST /api/transactions` already creates a payment link; persist `razorpay_ref` and update status on a webhook (`/api/razorpay/webhook`, verify signature).
5. **Types**: keep `src/lib/types.ts` as the contract; map snake_case DB rows → camelCase types in one place (`src/lib/mappers.ts`).

## Acceptance criteria
- Two different users in two different events never see each other's profiles/matches/transactions (verify via RLS, not just app code).
- All routes work in BOTH real and demo mode.
- `npm run build` clean; no service-role key used in any `NEXT_PUBLIC`/client path.

## Guardrails
- Never expose `SUPABASE_SERVICE_ROLE_KEY` to the client. Prefer the user-scoped client (RLS enforces isolation); use service-role only for privileged server jobs (e.g. writing matches for all users).
