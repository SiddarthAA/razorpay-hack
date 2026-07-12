# Razor

Razorpay-powered **checkout + live revenue dashboard + AI payments copilot (Hermes)** — built with Next.js 16, TypeScript, Tailwind v4, and shadcn/ui (base-nova). Mobile-first, dark by default.

> **Runs with zero secrets.** Checkout falls back to *simulate mode* and the agent falls back to a *mock brain*, so every screen works end-to-end before any keys or the Hermes service exist. Add env vars to go live — no code changes.

## Architecture

```
Browser ── Next.js frontend (Store · Dashboard · Agent)
                │
                ▼
        Next.js API routes  (BFF: orchestration + secrets)
             │        │
             ▼        ▼
        Razorpay    HERMES API   ← external AI/agent brain (hosted separately)
                    via src/lib/hermes.ts  ← the single swap-point
```

- **Frontend + BFF (this repo):** UI, checkout, dashboard, and all payments/transaction data.
- **Hermes (separate service):** the AI/agent brain. This repo talks to it through **one adapter** (`src/lib/hermes.ts`).

## Run locally

```bash
npm install
cp .env.example .env.local   # optional — blank works (mock/simulate mode)
npm run dev                  # http://localhost:3000
```

## Environment variables

| Var | Purpose |
|-----|---------|
| `RAZORPAY_KEY_ID` / `RAZORPAY_KEY_SECRET` | Test-mode keys. Blank → **simulate mode** (no real charge). |
| `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Same as key id; exposed to the browser checkout modal. |
| `HERMES_BASE_URL` / `HERMES_API_KEY` | External Hermes brain. Blank → local mock. |
| `ANTHROPIC_API_KEY` | Optional local Claude brain for the agent before Hermes is live. |

**Agent brain resolves in 3 tiers:** `HERMES_BASE_URL` → else `ANTHROPIC_API_KEY` → else heuristic mock.

## Hermes API contract (implement this on the Hermes server)

```
POST {HERMES_BASE_URL}/chat
  headers: Authorization: Bearer {HERMES_API_KEY}, Content-Type: application/json
  body: {
    message: string,
    history: { role: "user"|"assistant", content: string }[],
    context: { metrics: {...}, recentTransactions: [...] }
  }
  200 -> {
    reply: string,
    actions?: { type: "create_payment_link"|"none", amount?: number /*paise*/,
                currency?: string, description?: string, customer?: string }[]
  }
```

The BFF executes returned `actions` (e.g. creates the Razorpay payment link) — **Razorpay secrets never leave the Next backend.**

## Project structure

```
src/
  app/
    page.tsx            Store + checkout
    dashboard/page.tsx  Live revenue dashboard (polls every 5s)
    agent/page.tsx      Hermes chat
    api/                orders · verify · metrics · transactions · agent · mode
  components/           nav, checkout, charts, ui/ (shadcn)
  lib/
    hermes.ts           Hermes adapter (the swap-point)
    razorpay.ts         Razorpay client + simulate fallback
    data.ts             Seed transactions + metrics
    types.ts · format.ts · utils.ts
```

## Deploy (Vercel)

```bash
npm i -g vercel
vercel login
vercel --prod
```

Add the env vars in the Vercel dashboard (or `vercel env add`) to switch from simulate/mock to live.
