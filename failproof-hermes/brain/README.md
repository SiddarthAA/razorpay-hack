# Razor Brain — adapter (our Hermes ↔ their app)

Makes our FailproofAI-guarded Hermes agent speak the **Razor** app's Hermes
contract (`src/lib/hermes.ts` + README `/chat`). Their Vercel app points
`HERMES_BASE_URL` at this service; we are the agent brain.

## Endpoints
- `GET  /health`
- `POST /chat`    `{message, history, context}` → `{reply, actions[]}` — the copilot.
  When the agent settles a payment it calls the guarded `settle_payment` tool;
  FailproofAI enforces the user's spend cap **outside the model**. Over-cap →
  blocked → the agent renegotiates → the approved amount comes back as a
  `create_payment_link` action the Razor BFF executes (Razorpay stays in Next).
- `POST /ingest`  `{event_id, profiles}` → `{batch_id}` (ack).
- `POST /matches` `{event_id, profile_id}` → `{matches[]}` — LLM-ranked from the
  event's real attendees (read from Supabase). Returns `[]` if Supabase is
  unset, so Razor falls back to seeded matches.

## Config (env)
See `.env.example`. Needs `HERMES_URL`/`HERMES_KEY` (our api_server) and a
`BRAIN_KEY` (what Razor sends as `HERMES_API_KEY`). `SUPABASE_URL` +
`SUPABASE_SERVICE_KEY` enable `/matches`.

The per-user spend cap comes from `context.spendLimitPaise` (Razor passes it) →
written to `~/.mandi/sessions/<profileId>.json` as the trusted per-session
policy the FailproofAI hook reads. Global fallback: `MANDI_DEFAULT_CAP_INR`.

## Run
```bash
cp .env.example .env && edit it
bash run.sh                 # http://0.0.0.0:8790
```

## Deploy (office PC, next to Hermes)
Run it there so it reaches Hermes on localhost:8642 and writes the session
policy files the hook reads. Expose to Vercel with **Tailscale Funnel** (public
HTTPS), then give the teammate that URL + `BRAIN_KEY`. See `deploy.md`.
