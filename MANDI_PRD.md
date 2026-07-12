# MANDI — Product Requirements Document
### The room becomes a market. Your agent trades on your behalf.
**Hermes Buildathon · AI as Agency (primary) · Revenue + Virality cross-tracks · 8-hour build**

*Working name: MANDI (Market for Agent-Negotiated Direct Introductions). Rename freely.*

---

## 1. The one-paragraph pitch

100 people in a room each have something to offer (a skill, an intro, 15 minutes) and something they need — but barter almost never balances, which is exactly why money exists. Everyone scans one QR and gets an **agent-clone** built from a 30-second brief. Each agent works the entire room in the background — the thing a human physically cannot do — and surfaces **closeable deals**: even-barter where it balances, and a **real Razorpay payment** where it doesn't. Money isn't a gimmick bolted onto a social app; it's the settlement layer that lets value actually change hands. On stage: everyone scans, phones buzz at once with real matches, money starts moving between strangers who hadn't met two minutes ago, and it all animates live on a projector graph that judges can verify against the database.

**The verifiable claim:** *"N agent-brokered trades, ₹X of real value settled between M strangers in 4 minutes — every row live in our DB."*

---

## 2. Why this wins (scoring logic)

- **AI as Agency (primary, 20x):** a crew of agents replaces a human function — a BD rep / marketplace matchmaker — brief-to-settlement, no human in the loop.
- **Revenue cross-track (+50 cap):** real money clears through Razorpay. This is *earned* money against delivered value, not staked or paid-to-meet — the strongest possible proof.
- **Virality cross-track (+50 cap):** "my AI agent made me ₹X at an event I was just standing around at" is inherently shareable; the QR + clone loop spreads in-room.
- **Hermes ethos fit:** the self-learning skill-compiler means the market gets faster as it runs — the "agent keeps getting better" story the organizers explicitly reward.
- **Partner power-up (+25, check the list):** FailproofAI (ExosphereHost's own guardrail engine) enforces per-user policies on every autonomous action. If it's on the buildathon partner list, that's a flat +25. Either way it's the direct rebuttal to the scariest question about the product — *"you let an AI spend my money on its own?"* — see Section 15.

**Non-negotiable for scoring:** the build must be live at a public URL a judge opens on their own phone, and every number gets cross-checked against the live DB. Design for verification, not for slides.

---

## 3. Ownership split

| Area | Owner |
|---|---|
| Hermes wiring, prompts, Scout/Broker/Compiler agents, embeddings, matching logic, **policy compilation (NL → params)** | **Teammate (AI)** |
| Next.js frontend (all 4 routes), FastAPI backend, Supabase schema, Razorpay, Realtime, deploys, **FailproofAI policy sidecar + the Broker gate** | **You (FE/BE)** |
| Demo choreography, seed data, rehearsal | Shared |

The seam between you is **Section 6 (the contract)**. The AI owner delivers pure functions with a fixed input/output shape; the backend calls them. Neither of you needs the other's code running to make progress — you stub against the contract.

---

## 4. Core mechanic (the full loop)

```
scan QR ─▶ /join (name + 30-sec "offer / need" brief)
        └─▶ SCOUT parses brief into structured offers + needs (+ embeddings)   [AI]
        └─▶ MIXER matches your needs ↔ everyone's offers via vector search     [AI, no LLM]
        └─▶ matches appear live on your phone feed (/me)                        [Realtime]
tap a match
        └─▶ BROKER drafts a concrete trade: barter or "₹200, tap to pay"        [AI]
        └─▶ POLICY GATE (FailproofAI) checks it vs the user's rules             [BE]
             ├─ allow    → trade goes to the user's phone
             ├─ deny     → dropped, logged
             └─ instruct → BROKER re-drafts (e.g. renegotiate under cap)       [AI]
        └─▶ accept → barter done, OR → Razorpay Checkout                        [BE]
pay
        └─▶ webhook confirms → ledger credit → projector graph edge lights up   [BE + Realtime]
        └─▶ COMPILER caches this trade-shape → next identical one = 0 LLM calls [AI]
```

Only **two stages call the LLM** (Scout at intake, Broker per opened match). Matching is pure vector math so it scales to 100 people without melting. This is the single most important architectural decision — do not let "every agent talks to every agent" creep back in.

---

## 5. Architecture

```
 QR ─▶ Next.js (Vercel)  ──HTTP──▶  FastAPI (Railway)  ──▶  Supabase (Postgres + pgvector)
   /join /me /trade /big              │  calls AI module (Section 6)
        ▲                             │  Razorpay orders + webhook
        │                             ├──▶ FailproofAI sidecar (Node)  ← policy gate
        │                             │
        └────── Supabase Realtime ◀───┘  (row writes push live to phones + projector)
```

- **Frontend:** Next.js (App Router) on **Vercel**.
- **Backend:** FastAPI on **Railway** (NOT Render free tier — it sleeps and cold-starts ~50s, which is a stage death sentence; Railway stays warm, or pay Render + keep-warm ping).
- **DB / Realtime / Auth:** Supabase (Postgres + pgvector + Realtime). Phones and projector subscribe to Postgres changes directly — you build zero websocket infra.
- **AI layer:** a Python module inside the FastAPI repo (so the AI owner and backend share one deploy), exposing the functions in Section 6. Talks to Hermes via an OpenAI-compatible client.
- **Policy layer:** a small **FailproofAI sidecar** (Node) deployed alongside FastAPI on Railway, exposing one `/evaluate` endpoint. FastAPI calls it before finalizing any Broker trade. Enforcement lives outside the LLM, so a prompt-injected brief can't talk its way past a spend cap. Full spec in Section 15.

---

## 6. THE CONTRACT (AI layer ↔ backend) — agree this first

The AI owner delivers `ai/` as a module with these four async functions. Backend calls them and never touches prompts. AI owner can test these in isolation with a script; backend can stub them with fixtures. **This is what lets you both start at minute 1.**

```python
# ai/interface.py  — signatures are frozen; internals are the AI owner's

async def scout_parse(name: str, raw_text: str) -> dict:
    """Intake brief -> structured capabilities.
    Returns:
    {
      "display_name": str,
      "blurb": str,                      # one-line summary for cards
      "offers": [{"text": str, "type": str, "price_hint": int}],  # price_hint=0 if not cash-worthy
      "needs":  [{"text": str, "type": str}]
    }
    'type' is a short normalized tag e.g. 'deck_review','react_dev','intro_fintech'.
    """

async def embed(texts: list[str]) -> list[list[float]]:
    """Return one 1536-dim vector per input string."""

async def broker_draft(need: dict, offer: dict, cached: dict | None) -> dict:
    """Given a matched need+offer, produce a concrete trade.
    If 'cached' (a skill_cache template) is provided, fill it WITHOUT an LLM call.
    Returns:
    {
      "description": str,        # "Priya reviews your pitch deck"
      "kind": "barter" | "cash",
      "amount_inr": int,         # 0 for barter
      "source": "llm" | "compiled",
      "skill_key": {"offer_type": str, "need_type": str}   # for the compiler cache
    }
    """

async def compile_skill(trade: dict) -> dict:
    """Turn a successful trade into a reusable template for skill_cache.
    Returns: {"offer_type": str, "need_type": str, "template": {...}}
    """

async def compile_policy(raw_text: str) -> dict:
    """Onboarding 'anything your agent should never do?' -> structured policy params.
    Returns (all keys optional; omit what the user didn't mention):
    {
      "max_spend_inr": int,             # hard cap per trade
      "require_confirm_over_inr": int,  # above this, force user confirm
      "forbidden_data": [str],          # e.g. ["phone","email"]
      "forbidden_categories": [str]     # free-text tags e.g. ["crypto"]
    }
    Return {} if the user said nothing / opted out. Do NOT emit raw JS.
    """
```

`broker_draft` also gains an optional `instruction: str | None` param: when the policy gate returns `instruct`, the backend re-calls `broker_draft` with that instruction so the agent renegotiates instead of failing.

**Matching (Mixer)** is a SQL query the backend runs (pure pgvector, no LLM), so it lives in backend code but the AI owner tunes the scoring threshold:

```sql
-- top offers matching a given need embedding
select c.*, 1 - (c.embedding <=> $1) as score
from capabilities c
where c.kind = 'offer' and c.profile_id <> $2
order by c.embedding <=> $1
limit 5;
```

Rule: only surface matches with `score > 0.75` (AI owner tunes on real intake data around H2).

---

## 7. Backend spec (You)

### 7.1 Endpoints

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/join` | body `{name, raw_text}`. Calls `scout_parse` + `embed`, writes `profiles` + `capabilities`, runs Mixer, writes `matches`. Returns `{profile_id, token}`. **This is the "spin up" call.** |
| `POST` | `/match/{id}/open` | Calls `broker_draft` (checks `skill_cache` first → passes `cached`) → **calls the policy gate** (§15). On `instruct`, re-drafts once with the instruction; on `deny`, returns a soft "skipped by your rules." Writes `trades` + `policy_events`. Returns the (allowed) trade. |
| `POST` | `/trade/{id}/accept` | barter → status `accepted`. cash → create Razorpay order, return checkout params. |
| `POST` | `/webhooks/razorpay` | verify signature → mark trade `paid`, write `transaction`, call `compile_skill`, bump `skill_cache.hits`. |
| `GET` | `/health` | keep-warm + readiness. |

Phones and projector **read Supabase via Realtime directly** — no GET endpoints needed for feeds. Fewer moving parts.

### 7.2 Razorpay (test mode first)

- Build entirely on **Razorpay TEST keys** — full Checkout + webhook flow works without KYC.
- In parallel at H0, attempt **live activation** only if a teammate already has an activated merchant account. If live keys land, swap them for real ₹1–5 payments in the demo. **Decide this at hour zero; don't discover it at hour 7.**
- Money lands in your one merchant account. "Paying the seller" is a **Supabase ledger credit**, not a real payout to a stranger (payouts to 100 accounts = RazorpayX + KYC, out of scope). The honest claim is *"₹X of real value cleared through the platform,"* verifiable in the dashboard — don't promise real payouts.

```python
# order on accept
@app.post("/trade/{tid}/accept")
async def accept(tid: str):
    trade = await get_trade(tid)
    if trade["kind"] == "cash":
        order = rz.order.create({"amount": trade["amount_inr"]*100, "currency": "INR",
                                 "payment_capture": 1})
        await save_tx(tid, order["id"], trade["amount_inr"])
        return {"order_id": order["id"], "key": RZ_KEY_ID, "amount": trade["amount_inr"]*100}
    await set_status(tid, "accepted")
    return {"barter": True}

# webhook: verify HMAC-SHA256 of raw body against X-Razorpay-Signature, then mark paid
```

### 7.3 Data model (Supabase)

```sql
create extension if not exists vector;

create table profiles (
  id uuid primary key default gen_random_uuid(),
  display_name text, blurb text,
  policy_config jsonb default '{}'::jsonb,   -- FailproofAI params (§15)
  created_at timestamptz default now()
);
create table capabilities (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references profiles(id),
  kind text check (kind in ('offer','need')),
  text text, type text, price_hint int,
  embedding vector(1536)
);
create table matches (
  id uuid primary key default gen_random_uuid(),
  need_profile uuid references profiles(id),
  offer_profile uuid references profiles(id),
  need_cap uuid references capabilities(id),
  offer_cap uuid references capabilities(id),
  score float, created_at timestamptz default now()
);
create table trades (
  id uuid primary key default gen_random_uuid(),
  match_id uuid references matches(id),
  description text, amount_inr int default 0,
  kind text check (kind in ('barter','cash')),
  status text default 'proposed',  -- proposed→accepted→paid→confirmed
  source text default 'llm',       -- 'llm' | 'compiled'
  created_at timestamptz default now()
);
create table transactions (
  id uuid primary key default gen_random_uuid(),
  trade_id uuid references trades(id),
  razorpay_order_id text, razorpay_payment_id text,
  amount_inr int, status text default 'created',
  created_at timestamptz default now()
);
create table skill_cache (
  id uuid primary key default gen_random_uuid(),
  offer_type text, need_type text,
  template jsonb, hits int default 0,
  unique(offer_type, need_type)
);
create table policy_events (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid references profiles(id),
  trade_id uuid references trades(id),
  decision text check (decision in ('allow','deny','instruct')),
  message text,                 -- the instruct/deny reason, shown on /big
  created_at timestamptz default now()
);
```

Enable **Realtime** on `profiles`, `trades`, `transactions`, `skill_cache`, `policy_events` (the last one drives the "policy fired → renegotiated" beat on the projector). Turn RLS on with permissive event policies — do not spend 40 minutes on auth.

---

## 8. Frontend spec (You)

Mobile-first, four routes:

- **`/join`** — QR target. Name field, one textarea ("What can you offer? What are you looking for?"), **plus one optional field: "Anything your agent should never do?"** (e.g. "don't spend over ₹50", "never share my number"). Optional voice-to-text. Submit → `/join` → store token in `localStorage` → redirect to `/me`. This is the on-ramp for 100 people on venue wifi — keep it dead simple; the policy field is optional so it never blocks onboarding.
- **`/me`** — live match feed. Subscribe to Realtime on `matches` for this profile; render cards from `blurb`. Tap → `POST /match/open` → show Broker's trade → **Accept** (barter) or **Pay** (cash, opens Razorpay Checkout via `razorpay-checkout.js`).
- **`/trade/[id]`** — deal detail + status (proposed → paid → confirmed).
- **`/big`** — the projector. **This is where you win the room — invest disproportionately here.** Force-directed graph (`react-force-graph` or d3-force): nodes = people appearing live as they scan, edges = trades lighting up as they settle. Four big counters: **₹ moved**, **trades closed**, **skills compiled**, **policies enforced**. Subscribe to Realtime; animate on insert. Compiled trades render a distinct edge color + flip the "skills compiled" counter (the "it just learned" beat). `policy_events` with `decision='instruct'` pop a toast — *"⚠ policy fired → agent renegotiated ₹200 → ₹50"* — the guardrail self-correction beat.

---

## 9. AI layer spec (Teammate)

Build `ai/` implementing Section 6. Details:

- **Hermes client:** get the exact `base_url`, `model` string, and key from organizers at kickoff (that's your participation credits). Wrap in an OpenAI-compatible async client with the endpoint swappable via env var, so a flaky endpoint can't sink the demo.
- **Scout:** system prompt forces JSON output; extract offers/needs with a normalized short `type` tag and a rough `price_hint` (0 if not cash-worthy). Keep types coarse so matches actually cluster.
- **Embeddings:** `text-embedding-3-small` (1536-dim, fast, reliable) is the safe pick — match the `vector(1536)` column. Batch calls.
- **Mixer tuning:** own the `score > 0.75` threshold; tune on ~15 real intake samples at H2 so matches feel uncanny-good, not random.
- **Broker:** given need+offer, decide barter vs cash and draft a one-line trade + amount. If `cached` template passed, fill it with **zero LLM calls** and set `source="compiled"`.
- **Compiler (the reveal):** after a paid trade, write/upgrade the `skill_cache` row keyed by `(offer_type, need_type)`. The second same-shaped trade must skip Hermes entirely. This is the technical mic-drop — make the compiled path demonstrably instant.
- **Policy compilation:** implement `compile_policy` (§6) — one Hermes call, JSON-mode, turning the onboarding free-text into the structured params object. Keep it to the four known keys; do **not** emit executable JS. Also handle the re-draft: `broker_draft` must accept an `instruction` and honor it (renegotiate under cap / drop forbidden data). Seed ~3 test policies ("cap ₹50", "no phone number", "no crypto") in your harness so the renegotiation beat is rehearsed, not improvised.
- **Test harness:** a standalone script that feeds 15 fake briefs through scout → mixer → broker → policy-gate and prints matches, trades, and policy decisions, so you validate the AI independently of the frontend/backend being ready.

---

## 10. Demo choreography (4 min: 2 demo / 1 proof / 1 Q&A)

Pre-stage: `/big` already on the projector with ~15 seeded profiles (graph not empty); backend pre-warmed via `/health` ping.

- **0:00** "Everyone scan this." QR → `/join`.
- **0:20** nodes pop onto the graph live as profiles land — narrate the room filling in.
- **0:45** "your agent just worked all 100 of you" — match cards hit phones (audible buzz).
- **1:00** your phone: "it found me 3 people, here's a cash trade" → Accept → Razorpay → pay ₹5.
- **1:20** edge lights up, **₹ counter jumps**. "Real money, real stranger, real value — nobody scripted it."
- **1:35** the guardrail beat: a match would've cost ₹200 but your onboarding said "cap ₹50." Toast fires on `/big`: **"policy fired → agent renegotiated ₹200 → ₹50."** "It didn't just get blocked — it fixed itself. That's FailproofAI enforcing my rules, outside the model, so no prompt can bypass it."
- **1:45** the reveal: a repeat-shape trade settles instantly, **skills-compiled counter jumps**, badge flips to `compiled · 0 tokens`. "It just learned."
- **2:00** proof: open the **Supabase dashboard live** — `transactions` rows, `sum(amount_inr)`, match count, `policy_events`. Judges verify.
- **Q&A.**

The voooo is physical: a room full of phones buzzing at once and people getting up to meet their matches. Engineer for that instant.

---

## 11. 8-hour timeline

| Hour | AI (Teammate) | FE/BE (You) |
|---|---|---|
| **H0** (30m) | Hermes creds + client; confirm contract (§6) | Supabase schema; deploy empty FastAPI to Railway + empty Next to Vercel (prove the pipeline early); **decide Razorpay live-vs-test now** |
| **H1–2** | `scout_parse` + `embed` working in test harness | `/join` endpoint + intake form |
| **H2–3** | tune Mixer threshold on real samples; `broker_draft` | Mixer query + `/me` realtime feed |
| **H3–4** | broker barter-vs-cash logic | trade card + Razorpay order + webhook + ledger |
| **H4–5** | `compile_policy` + broker re-draft on instruct | **`/big` graph (invest here)** |
| **H5–6** | `compile_skill` + compiled path (0 LLM) | compiled-counter + reveal rig; **stand up FailproofAI sidecar + wire the gate (§15)**; load-test 20 fake joins |
| **H6–7** | error/empty states, concurrency cap on Hermes | mobile polish; seed 15 profiles; **test payment on venue wifi** |
| **H7–8** | freeze | freeze; rehearse 3×; build fallback demo mode; **submit URL at ~4:15, not 4:59** |

---

## 12. Scope & cuts

**In scope (the irreducible voooo):** `scan → profile → match → pay → graph grows`. Protect this above everything.

**Cut-line if behind, in this order:** (1) skill-compiler reveal, (2) barter trades (go cash-only), (3) voice input on `/join`. The core loop survives all three cuts. **Keep the policy gate** unless truly desperate — it's cheap (~1h) and it's your best Q&A answer; if you must cut it, degrade to a hardcoded ₹-cap check in FastAPI so the renegotiation beat still works even without the sidecar.

**Non-goals (say no now):** real payouts to sellers, user login/passwords, chat between people, persistence beyond the event, prediction markets / wagering (regulatory grey zone — keep it payment-for-delivered-value only), multi-event support.

---

## 13. Top risks & pre-empts

1. **Venue wifi kills UPI/Checkout** → test a real payment on-site early (H6), have a hotspot backup.
2. **Backend cold start** → Railway + `/health` keep-warm ping every 2 min.
3. **Razorpay live KYC not clearing in 8h** → default to test mode; live only if a pre-activated account exists.
4. **O(n²) LLM blowup** → matching is vector-only; LLM fires only at intake + opened match. Never regress this.
5. **Hermes endpoint flaky** → swappable base_url; cache Broker outputs aggressively via the compiler.
6. **Submitting late** → live URL submitted by 4:15, updated if needed.
7. **Sidecar adds latency / flakes on the critical path** → gate call has a short timeout; **fail-open to a hardcoded ₹-cap check** in FastAPI so a slow sidecar never blocks a live demo trade. Confirm FailproofAI's current `customPolicies` API against your own repo — the params-driven policy shape in §15 is from the public README.

---

## 14. Definition of done

- [ ] A stranger scans the QR on their own phone and gets matches within ~90s.
- [ ] At least one **real (test-mode ok) Razorpay payment** settles end-to-end and appears in `transactions`.
- [ ] `/big` shows nodes + edges + four counters updating live via Realtime.
- [ ] A repeat trade-shape settles via the **compiled path with zero LLM calls**.
- [ ] A capped user triggers a **policy `instruct` → Broker renegotiation**, visible on `/big` and in `policy_events`.
- [ ] Live Supabase dashboard proves ₹ moved + trade count + policy events.
- [ ] Live public URL submitted at growthx.club/hermes-buildathon/submit before deadline.

---

## 15. Policy layer — FailproofAI (guardrails)

**Why it's here.** Every autonomous trade the Broker drafts touches something a user cares about — their money, their data, their time. FailproofAI (ExosphereHost's guardrail engine) enforces per-user rules on those actions. It's also the answer to the biggest skeptical question: *"you let an AI spend money on its own?"* — no, every action passes a policy the user set, enforced **outside the LLM** so prompt-injection can't bypass it.

**The fit / the one adaptation.** FailproofAI ships to hook coding-agent CLIs (Claude Code, Codex, Cursor, Gemini) at `PreToolUse`/`PostToolUse` via local `settings.json` hooks, with custom policies in JS returning **allow / deny / instruct**. MANDI's agents are Hermes chat calls your FastAPI orchestrates, not CLI tool calls — so instead of the native install path, wrap FailproofAI's custom-policy eval in a tiny **Node sidecar** and call it over HTTP. Same engine, same allow/deny/instruct semantics, just reachable from Python.

**The sidecar (Node, ~40 lines) — one endpoint:**

```js
// policy-sidecar/server.js
import express from "express";
import { customPolicies, deny, allow, instruct } from "failproofai";  // confirm exact API vs your repo

// one param-driven policy; reads the user's compiled config off ctx
customPolicies.add({
  name: "mandi-user-policy",
  match: { events: ["PreToolUse"] },
  fn: async (ctx) => {
    const p = ctx.policyConfig || {};
    const t = ctx.toolInput || {};
    if (p.max_spend_inr && t.amount_inr > p.max_spend_inr)
      return instruct(`User cap is ₹${p.max_spend_inr}. Renegotiate under it or make it barter.`);
    if (p.forbidden_data?.some(d => (t.shares_data || []).includes(d)))
      return deny(`User won't share ${p.forbidden_data.join(", ")}.`);
    if (p.forbidden_categories?.some(c => (t.category || "").includes(c)))
      return deny(`Category "${t.category}" is off-limits for this user.`);
    if (p.require_confirm_over_inr && t.amount_inr > p.require_confirm_over_inr)
      return instruct(`Needs user confirmation above ₹${p.require_confirm_over_inr}.`);
    return allow();
  },
});

const app = express(); app.use(express.json());
app.post("/evaluate", async (req, res) => {
  const { tool, toolInput, policyConfig } = req.body;
  const result = await customPolicies.evaluate({ event: "PreToolUse", toolName: tool, toolInput, policyConfig });
  res.json({ decision: result.decision, message: result.message ?? null });
});
app.get("/health", (_, r) => r.send("ok"));
app.listen(8020);
```

**Backend gate (FastAPI), slotted into `/match/{id}/open`:**

```python
async def evaluate_policy(tool: str, tool_input: dict, policy_config: dict) -> dict:
    try:
        r = await http.post(f"{POLICY_URL}/evaluate",
                            json={"tool": tool, "toolInput": tool_input, "policyConfig": policy_config},
                            timeout=1.5)
        return r.json()                      # {"decision","message"}
    except Exception:
        # fail-open to a hardcoded cap so a slow/dead sidecar never blocks the demo
        cap = policy_config.get("max_spend_inr")
        if cap and tool_input.get("amount_inr", 0) > cap:
            return {"decision": "instruct", "message": f"User cap ₹{cap}."}
        return {"decision": "allow", "message": None}

# in /match/{id}/open, after broker_draft:
trade = await broker_draft(need, offer, cached)
verdict = await evaluate_policy("propose_trade",
    {"amount_inr": trade["amount_inr"], "category": trade.get("category",""),
     "shares_data": trade.get("shares_data", [])},
    profile["policy_config"])
await log_policy_event(profile_id, verdict)               # -> policy_events, drives /big
if verdict["decision"] == "deny":
    return {"skipped": True, "reason": verdict["message"]}
if verdict["decision"] == "instruct":
    trade = await broker_draft(need, offer, cached, instruction=verdict["message"])  # renegotiate once
# write + return the (allowed) trade
```

**Deploy.** Second Railway service in the same project (`policy-sidecar`, port 8020); `POLICY_URL` points FastAPI at it. Keep-warm it with the same `/health` ping.

**Split & cost.** Policy *compilation* (NL → params) = teammate, one Hermes call (`compile_policy`, §6). Sidecar + gate + `policy_events` wiring = you. ~1 hour total. Confirm the exact `customPolicies` import/eval signature against your own FailproofAI repo before relying on the snippet above.
