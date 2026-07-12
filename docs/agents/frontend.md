# PRD — Frontend Agent

**Mission:** Make the authenticated, multitenant experience feel finished — real auth UX, correct gating, live-data states, and polish across the room / connections / settings.

## Context
- Pages: `/` (landing+login), `/onboarding` (3-step wizard w/ event code), `/room`, `/connections`, `/settings`.
- Design system: shadcn/ui (base-nova), tokens only, dark-first, mobile-first. Shared kit: `ProfileCard`, `TagList`, `PageHeader`, `StatCard`, `social-icons`. Rules in `docs/agents/README.md` (no `asChild`; brand icons via `social-icons`; amounts in paise via `formatINR`).
- Browser auth client: `import { createClient } from "@/lib/supabase/client"`.

## Tasks
1. **Onboarded-gating (client + server).** After sign-in, route to `/onboarding` if `profile.onboarded` is false, else `/room`. Add a server check in `/onboarding` and `/room` (redirect appropriately). Coordinate the rule with the backend agent (`getSessionContext`).
2. **Auth UX polish** (`src/app/page.tsx`): inline field validation, error states, a "magic link" option (`signInWithOtp`), loading/disabled states, "forgot password". Show the signed-in user's avatar + email in the nav; wire real sign-out (already POSTs `/auth/signout`).
3. **Onboarding**: validate the event code against `/api/events/join` on Step 1 (show the joined event name), not only on finish. Prefill name/email from the Supabase session. Persona picker instead of hardcoded "other".
4. **Room** (`/room`): show the *current event* in the hero (name/venue/live count from `/api/stats`), presence ("online now"), and a "best match" highlight. Real avatars (e.g. DiceBear) via `avatar_url`.
5. **Connections**: make Approve/Decline/Pay reflect server state (optimistic + reconcile). Empty/error states for a brand-new user with no matches yet ("Your agent is finding matches…").
6. **Settings**: connected-accounts should reflect real OAuth status once wired; keep mocked until then.
7. **Loading/empty/error** states everywhere data is fetched; skeletons already exist — use them.

## Acceptance criteria
- A fresh signup → onboarding (with event code) → room, with no dead-ends and no flashes of protected content.
- Fully responsive at 375px; no horizontal scroll; nav hidden on `/`, `/onboarding`, `/auth`.
- `npm run build` clean.
