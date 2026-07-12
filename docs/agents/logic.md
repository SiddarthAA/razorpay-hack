# PRD — Logic / QA Agent

**Mission:** Prove the multitenant + auth system is correct and isolated. Find the ways it leaks, breaks, or dead-ends before users do. Report findings, add guards/tests.

## Context
- Auth: Supabase (email+password + magic link), gating in `src/proxy.ts`, RLS in `supabase/migrations/0001_init.sql`.
- Multitenancy: users belong to events via `event_members`; all data is meant to be event-scoped.

## Test matrix
1. **Auth flows** (against live Supabase, anon key set):
   - sign up → (email confirm on/off) → session behavior; sign in; wrong password; sign out clears session; magic link callback (`/auth/callback`).
   - Protected routes (`/room`, `/connections`, `/settings`, `/onboarding`) redirect to `/` when logged out; `?next=` round-trips after login.
2. **Multitenancy isolation (critical).** Create User A in Event X and User B in Event Y. Assert via direct Supabase queries (as each user's JWT) that:
   - A cannot select B's profile, matches, connections, or transactions.
   - `join_event` with a bad code errors; with a good code adds exactly one membership (idempotent).
   - RLS — not app code — enforces all of the above. Try to bypass from the client with the anon key.
3. **Onboarding**: event code required; invalid code blocks finish; finishing sets `onboarded=true` and creates the profile (via trigger) exactly once.
4. **Demo ↔ real parity**: every route works with keys absent (demo) and present (real). No route 500s when Supabase is unset.
5. **Payments**: deal creation returns a link; status transitions on webhook; amounts are paise end-to-end (no ₹100× bugs).
6. **Edge cases**: duplicate signup, re-onboarding, user with zero matches, event with one member, very long inputs, emoji, XSS in profile fields.

## Deliverables
- A findings report (severity-ranked) + fixes for anything that leaks across tenants (treat cross-tenant reads as **critical**).
- Lightweight e2e checks (Playwright or scripted `fetch` against a running instance) for the auth + isolation happy/sad paths.
- A short "how to verify" runbook in this folder.

## Definition of done
- Zero cross-tenant data access provable via RLS. No auth bypass. No route 500 in demo or real mode. Onboarding cannot be completed without a valid event code.
