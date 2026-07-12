# MANDI ↔ Hermes ↔ FailproofAI — integration seam

This is the contract between **our half** (Hermes brain + FailproofAI guardrail, on the office PC) and **the teammate's half** (frontend + backend + Supabase + Razorpay). Neither side needs the other running to build against this doc.

```
Teammate's app (frontend + backend)                Office PC (our half)
        │                                          ┌───────────────────────────────┐
        │  HTTPS over Tailscale                     │  Hermes gateway  :8642 /v1/*   │
        └──────────────────────────────────────────▶  (DeepSeek V4 via LiteLLM)     │
                                                    │        │ every tool call       │
                                                    │        ▼ pre_tool_call hook     │
                                                    │  FailproofAI  (allow / block)  │
                                                    │        │                        │
                                                    │  Dashboard :8020  (proof screen)│
                                                    └───────────────────────────────┘
```

## 1. How the backend talks to Hermes

Hermes ships an **OpenAI-compatible API server** (`api_server` platform, port **8642**). Enable it (our side) and expose 8642 over Tailscale; the backend calls it with a bearer token.

- Base URL: `http://<office-pc-tailscale-name>:8642/v1`
- Auth: `Authorization: Bearer <API_SERVER_KEY>`
- **Per-user session:** send header `X-Hermes-Session-Id: <mandi_profile_id>` on `POST /v1/chat/completions`, **or** create a session via `POST /api/sessions` and use `POST /api/sessions/{id}/chat`.
- **Agentic run (recommended for trades):** `POST /v1/runs` → returns `run_id`; stream lifecycle with `GET /v1/runs/{run_id}/events` (SSE). A tool call held by a guardrail surfaces as a `waiting_for_approval` run state / approval event — render that as the "policy fired" moment.

## 2. How a trade becomes a guarded action (the important bit)

For FailproofAI to enforce a spend cap, the agent's spend must be a **structured tool call**, not a raw `terminal` command. The agent calls one of these tools:

| tool_name        | tool_input                                                                 |
|------------------|-----------------------------------------------------------------------------|
| `propose_trade`  | `{ "amount_inr": int, "counterparty": str, "category": str, "shares_data": [str] }` |
| `settle_payment` | `{ "amount_inr": int, "counterparty": str, "category": str, "shares_data": [str] }` |

- `amount_inr` — proposed spend; `0` = even barter.
- `shares_data` — any personal data the trade would reveal, e.g. `["phone"]`.
- `category` — coarse tag, e.g. `"deck_review"`, `"crypto"`.

On every such call, FailproofAI's `mandi-user-policy` runs on `pre_tool_call` and returns **allow** or **block**. On block, Hermes feeds the reason back to the agent, which re-proposes — e.g. *"₹200 exceeds the user's cap of ₹50. Renegotiate to ₹50 or less, or make it an even barter."* → the agent comes back with ₹50. That deny→retry loop is the **"policy fired → renegotiated ₹200 → ₹50"** beat.

These two tools are provided by our **`mandi-trade` Hermes plugin** (`hermes/mandi-trade/`), deployed to `~/.hermes/plugins/mandi-trade/` and enabled by `setup/bind.sh` — no fork of hermes-agent. The agent must be prompted/skilled to call `settle_payment`/`propose_trade` for spends (teammate's system prompt).

### What the tool does with the trade (backend contract)

After the guardrail allows a call, the plugin handler forwards to the teammate's backend **iff** `MANDI_BACKEND_URL` is set (otherwise it returns a self-contained result, so the demo runs standalone):

| tool            | POST to                       | body                                                              | expected response |
|-----------------|-------------------------------|------------------------------------------------------------------|-------------------|
| `propose_trade` | `{MANDI_BACKEND_URL}/trades`  | `{amount_inr,counterparty,category,shares_data,session_id,kind,status:"proposed"}` | your trade row / JSON (returned to the agent verbatim) |
| `settle_payment`| `{MANDI_BACKEND_URL}/trades/settle` | `{amount_inr,counterparty,category,shares_data,session_id,kind:"cash"}` | e.g. Razorpay `{order_id,key,amount}` |

`session_id` is the Hermes session id (your `X-Hermes-Session-Id` / MANDI profile id). If you'd rather own trade creation entirely on the backend, ignore the forward and just read the tool result from the run's SSE events — the guardrail still fired regardless.

## 3. The guardrail config

**v1 (default, zero glue): a global cap.** `~/.mandi/mandi.env` sets `MANDI_DEFAULT_CAP_INR=50` (+ forbidden data/categories) for the whole gateway. Every agent is capped at ₹50. The block beat works out of the box.

**v2 (per-user): a trusted session file.** To give each user their own caps (from the PRD's "anything your agent should never do?" field), write — on the office PC, keyed by the Hermes session id:

```
~/.mandi/sessions/<session_id>.json
{ "max_spend_inr": 50, "forbidden_data": ["phone","email"], "forbidden_categories": ["crypto"] }
```

The policy reads this file (trusted side channel — never model input) and it overrides the global env. Because the backend runs on a different machine, writing this file cross-machine needs a tiny registrar endpoint on our side — **out of scope for v1**; flip to it only if per-user caps are needed for the demo.

## 4. What each side owns

| Ours (office PC)                                   | Teammate's (app)                                  |
|----------------------------------------------------|---------------------------------------------------|
| Hermes running + `api_server` on :8642 over Tailscale | Call `/v1/*` with the bearer key + session id     |
| `failproofai --cli hermes` hook + `mandi-policies.mjs` | Render match/trade/pay UX + Supabase + Razorpay   |
| `mandi-trade` plugin (`settle_payment`/`propose_trade`) | Implement `/trades` + `/trades/settle` endpoints  |
| Dashboard :8020 for the projector                  | The `/big` projector graph + counters             |
| Set `MANDI_BACKEND_URL` to the backend             | Prompt the agent so it uses those tools for spends |

## 5. Verify the guardrail in isolation

```
cd failproof-hermes && npm install --ignore-scripts && npm test
```

Replays fake `pre_tool_call` payloads through the real FailproofAI binary — proves block/allow with no Hermes and no app running.
