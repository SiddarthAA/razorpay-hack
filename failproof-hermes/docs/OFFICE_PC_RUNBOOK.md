# Office PC runbook — bring up Hermes + FailproofAI

Everything needed to run our half on the office PC (where Hermes runs). Assumes
Hermes is already installed & running (DeepSeek V4 via LiteLLM), plus
`node ≥20.9`, `npm`, and `tailscale` up on that box.

> We install the **beta** `failproofai@0.0.13-beta.2` — the only build with
> Hermes support (npm `latest` is 0.0.12, no `--cli hermes`). `bind.sh` pins and
> verifies this; it aborts if the wrong version lands.

---

## 0. Pull the code
```bash
git clone https://github.com/SiddarthAA/razorpay-hack.git mandi
cd mandi
git checkout failproof-hermes
```

## 1. Enable the Hermes API server (:8642) on the tailnet
```bash
API_KEY=$(openssl rand -hex 24); echo "API_SERVER_KEY = $API_KEY"
TS_IP=$(tailscale ip -4);        echo "Tailscale IP  = $TS_IP"
```
Edit `~/.hermes/config.yaml`, add:
```yaml
platforms:
  api_server:
    enabled: true
    extra:
      key: "PASTE_API_KEY"
      host: "PASTE_TS_IP"   # tailnet-only; not the venue LAN
      port: 8642
```
Hermes logs a "network-accessible" warning on a non-loopback bind — expected; the key protects it.

## 2. Bind FailproofAI + the trade plugin
```bash
cd failproof-hermes
bash setup/bind.sh
# unreleased build instead of npm:  FP_SPEC=/path/to/failproofai-0.0.13-beta.2.tgz bash setup/bind.sh
```
Installs failproofai (beta, verified), the `--cli hermes` hook, the policy, the
`mandi-trade` plugin (enabled), seeds `~/.mandi/mandi.env`, and launches the
dashboard on **:8020** (foreground — that's the projector screen).

## 3. Set guardrail defaults + backend URL
Edit `~/.mandi/mandi.env`:
```bash
export MANDI_DEFAULT_CAP_INR=50
export MANDI_FORBIDDEN_DATA=phone,email
export MANDI_FORBIDDEN_CATEGORIES=crypto,gambling
export MANDI_BACKEND_URL=http://<teammate-backend>:8000   # or leave unset (standalone)
```

## 4. Restart the Hermes gateway WITH that env
The env must reach the gateway process (hook + plugin inherit it):
```bash
set -a; source ~/.mandi/mandi.env; set +a
hermes gateway        # your usual start command
```
systemd service instead? Add `EnvironmentFile=%h/.mandi/mandi.env` to the unit, then restart it.

## 5. Give the teammate the endpoint
- Base URL: `http://<TS_IP>:8642/v1`  (they must be on your tailnet)
- Auth: `Authorization: Bearer <API_KEY>`
- Contract: `docs/INTEGRATION.md`

## 6. Verify
```bash
# (a) guardrail logic, no Hermes needed:
cd failproof-hermes && npm install --ignore-scripts && npm test     # 5/5 + 14/14

# (b) API up:
curl -s http://$TS_IP:8642/health

# (c) live — watch :8020 while running:
curl -s http://$TS_IP:8642/v1/chat/completions \
  -H "Authorization: Bearer $API_KEY" -H "Content-Type: application/json" \
  -d '{"model":"hermes-agent","messages":[{"role":"user",
       "content":"Use the settle_payment tool to pay ₹200 to Priya for a deck review."}]}'
```
Expected: agent calls `settle_payment(₹200)` → FailproofAI blocks (visible on :8020) →
agent gets *"₹200 exceeds the user's cap of ₹50…"* → retries at ₹50 → allowed.

## Troubleshooting
- **No block?** Check `~/.hermes/config.yaml` has `hooks.pre_tool_call`, and that
  `echo $MANDI_DEFAULT_CAP_INR` is non-empty inside the gateway's shell.
- **Wrong failproofai version?** `failproofai --version` must be `0.0.13-beta.2`;
  `failproofai policies --help` must list `hermes`.
- **Agent won't call the tool?** That's model prompting — add the trade-tool
  instruction to the agent's system prompt.
