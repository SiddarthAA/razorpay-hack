# failproof-hermes

Our half of the MANDI buildathon build: **the Hermes agent brain + the FailproofAI guardrail bound to it.** The teammate owns the frontend/backend; this folder is everything that runs on the office PC where Hermes lives, plus the seam doc.

The point: **publicise FailproofAI** — show it enforcing a real per-user policy on an autonomous Hermes agent, outside the model, live on a dashboard.

## Layout

```
policies/mandi-policies.mjs   The FailproofAI custom policy (spend cap + data/category limits).
                              Auto-discovered because it matches *policies.mjs.
hermes/mandi-trade/           Hermes plugin providing propose_trade + settle_payment — the
                              structured tool calls the guardrail gates. Loads from
                              ~/.hermes/plugins/ (no fork of hermes-agent).
test/                         Replays fake pre_tool_call payloads through the REAL failproofai
                              binary (replay.sh) + checks the plugin (test_trade_plugin.py).
                              No Hermes, no app needed.
setup/bind.sh                 One command to bind failproofai + the plugin → Hermes on the office PC.
docs/INTEGRATION.md           The contract with the teammate's app (API, tool schema, backend, config).
session-store/                (v2) per-user policy files keyed by session id.
```

## Quick start

```bash
# Verify the guardrail logic locally (this repo, any machine):
cd failproof-hermes
npm install --ignore-scripts
npm test

# Bind it to Hermes (run ON the office PC where Hermes runs):
bash setup/bind.sh
```

## How it works

FailproofAI natively supports Hermes (`--cli hermes`). It installs a `pre_tool_call`
hook into `~/.hermes/config.yaml`; every tool call the agent makes is piped as JSON
to the failproofai binary, which runs our policy and answers `{"decision":"block"|...}`.
A block's reason is fed back to the agent, which renegotiates — the "₹200 → ₹50" beat,
native. Full mechanism in `docs/INTEGRATION.md`.
