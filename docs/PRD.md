# Razor — Product Requirements Document

**One-liner:** An AI-agent matchmaker for tech events. Every attendee gets an agent; the agents talk to each other in the background, find high-value matches, and surface actionable connections — including Razorpay-brokered deals — for the duration of the event.

**Status:** v0.1 · base scaffold. Built across multiple sessions.
**Stack (locked):** Next.js 16 · TypeScript · Tailwind v4 · shadcn/ui (base-nova) · **Supabase** (Auth + Postgres + Realtime) · Razorpay · **Hermes** (external ingest/match agent brain, via adapter).

---

## 1. Problem & Vision

At large tech events you physically cannot meet everyone worth meeting. Serendipity is low-bandwidth and biased toward whoever is loudest or nearest. **Razor** turns every attendee into an agent-represented node in a live graph. Agents ingest who you are and what you want, negotiate with other agents, and hand you a short, ranked list of *worth-your-time* connections — with the next action pre-drafted (intro, meeting, or a paid deal).

**Success feels like:** "I walked in knowing no one; Razor introduced me to 4 people I actually needed, and I closed one ₹15k automation deal — without hunting."

## 2. Product Concept

- Each attendee has a **profile** (identity + offers + wants + intent).
- **Hermes** batch-ingests profiles and runs **agent-to-agent matching**: each user's agent advocates for them, agents converse, and matches are scored with a rationale + a **suggested action**.
- Suggested actions range from *small talk / intro* → *service exchange* → *transaction* (e.g. "User X sells n8n automations, you want automation → connect + ₹X Razorpay link").
- Matching runs continuously (batches) until the event ends. The user **approves/declines**; approved matches become **connections**; deals settle via **Razorpay**.

## 3. Personas

| Persona | Wants | Offers |
|---|---|---|
| **Founder** | intros to investors, hires, pilot customers | equity story, a product |
| **Freelancer / builder** | paid gigs, collaborators | services (automations, design, dev) |
| **Investor / scout** | promising founders | capital, network |
| **Attendee / learner** | mentors, peers, jobs | curiosity, skills |

## 4. Core User Flow

```
Google login  →  connect LinkedIn / GitHub / Twitter (mocked in base)
      →  onboarding chat (who are you · why here · what you want · what you offer)
      →  profile saved to Supabase
      →  Hermes ingest → batch agent-to-agent matching        [deferred to a later session]
      →  matches + suggested actions returned
      →  approve / connect / pay (Razorpay)
      →  repeat in batches until event ends
```

## 5. Scope

### In scope — this session (the base)
- App shell + the **3 core pages** laid out with real UI (mock/seed data).
- Supabase client + **schema** (SQL migration) + auth wiring, with a **demo mode** that runs with zero Supabase keys (seeded attendees, fake local session) so the UI works immediately.
- Onboarding flow (mocked connectors + onboarding chat) that writes a profile.
- **Hermes ingest/match adapter + contract** stubbed (no matching logic yet — returns seed matches).
- Razorpay kept for the transaction rail (already built).

### Deferred — later sessions
- Real Hermes ingest + agent-to-agent matching logic.
- Real OAuth for LinkedIn / GitHub / Twitter + profile enrichment.
- Realtime "who's online in the room" via Supabase Realtime.
- Auto-approve payment automation + spend-limit enforcement server-side.
- Notifications / match feed streaming.

## 6. Architecture

```
Browser ── Next.js frontend (Overview · Connections · Settings · Onboarding)
                │
                ▼
        Next.js API routes (BFF)
           │        │         │
           ▼        ▼         ▼
       Supabase   Razorpay   HERMES API   ← external ingest/match brain
       (auth+db)             via src/lib/hermes.ts (adapter; stubbed in base)
```

- **Supabase**: source of truth for profiles, connections, transactions, settings.
- **Hermes**: given a batch of profiles, returns scored matches + suggested actions. This repo talks to it through **one adapter** (`src/lib/hermes.ts`).
- **Razorpay**: settles agent-brokered deals (existing orders/verify/payment-link code reused).

## 7. Data Model (Supabase Postgres)

| Table | Key columns |
|---|---|
| `profiles` | `id` (=auth.users.id), full_name, headline, bio, avatar_url, company, role, location, github_url, linkedin_url, twitter_url, **offers** text[], **wants** text[], interests text[], **intent** (why here), onboarded bool, created_at |
| `events` | id, name, venue, starts_at, ends_at (single hardcoded event in base) |
| `matches` | id, event_id, a_profile, b_profile, score, **rationale**, **suggested_action** jsonb, status (pending/approved/declined), created_at |
| `connections` | id, profile_id, other_profile_id, status (connected), created_at |
| `transactions` | id, from_profile, to_profile, amount_paise, description, razorpay_ref, status (created/captured/refunded), created_at |
| `settings` | profile_id, auto_approve bool, auto_approve_limit_paise, spend_limit_paise, discoverable bool |

RLS: a user reads all *discoverable* profiles (the room) but writes only their own rows. `matches`/`connections`/`transactions` scoped to rows involving the user.

## 8. The 3 Core Pages

### 8.1 Event Overview — `/` (the room)
- Header: event name + **live stat row** — attendees, online now, connections made, deals closed, GMV.
- Attendee grid/list: card = avatar, name, headline, company, **offers/wants tags**, "View" + "Connect".
- Search + filter (by offer/want/role). Empty/loading states via Skeleton.

### 8.2 My Connections & Transactions — `/connections`
- Tabs: **Matches** (agent-suggested: score, rationale, suggested action → Approve / Decline), **Connections** (accepted intros), **Transactions** (Razorpay deals with status + amount).
- Each match card shows the pre-drafted action and, where it's a deal, a "Pay / Request ₹X" button (Razorpay).

### 8.3 Settings — `/settings`
- **Profile editor**: name, headline, bio, links, offers/wants, intent.
- **Payments**: auto-approve toggle, auto-approve limit, total spend limit.
- **Privacy**: discoverable toggle. **Connected accounts**: LinkedIn/GitHub/Twitter (mocked connect buttons).

### 8.4 Onboarding — `/onboarding`
- Step 1: connect accounts (mocked — pick a sample or paste a URL).
- Step 2: onboarding chat/questions → who are you · why here · what you want · what you offer.
- Step 3: review → save profile → redirect to `/`.

## 9. Hermes Ingest/Match Contract (logic deferred; contract fixed now)

```
POST {HERMES_BASE_URL}/ingest
  body: { event_id, profiles: Profile[] }
  200 -> { batch_id }

POST {HERMES_BASE_URL}/matches
  body: { event_id, profile_id }
  200 -> { matches: [ { other_profile_id, score, rationale,
                        suggested_action: { type: "intro"|"service"|"transaction",
                                            amount_paise?, description? } } ] }
```

Base returns **seed matches** from the adapter so the UI demos end-to-end.

## 10. Payments (Razorpay)

Reused from v0: `orders` → `verify` (signature) → records a `transaction`; `payment-link` for agent-brokered deals. Simulate-mode fallback when keys absent. In this product a transaction is **between two attendees** brokered by a match's suggested action.

## 11. Tech Decisions (locked)

1. **Supabase** for auth + db + realtime (one platform, Google OAuth, realtime for the room).
2. **Connectors mocked** in the base (real OAuth deferred — LinkedIn/Twitter are approval-gated).
3. **Matching = UI shell** in the base (Hermes matching logic deferred; adapter + seed matches now).
4. **Demo mode**: everything runs with zero secrets (seed attendees + fake session), keys flip it live.

## 12. Roadmap

- **v0.1 (this session):** shell + 3 pages + onboarding + Supabase schema/client + Hermes adapter stub + Razorpay. Demo mode.
- **v0.2:** real Supabase project + Google auth live; profiles persist.
- **v0.3:** Hermes ingest + agent-to-agent matching returns real matches.
- **v0.4:** real GitHub OAuth + profile enrichment; Supabase Realtime "online now".
- **v0.5:** auto-approve payments + spend limits; deal settlement polish; final event dashboard.

## 13. Open Questions

- Single event vs multi-event (base assumes one hardcoded event).
- Match cadence: on-demand vs fixed batches (e.g. every 2 min).
- How much profile enrichment from GitHub/LinkedIn is worth the OAuth cost.
- Privacy/consent copy for agent-to-agent data sharing.
