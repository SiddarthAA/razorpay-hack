#!/usr/bin/env bash
#
# bind.sh — bind FailproofAI to the Hermes agent on THIS machine (the office PC
# where Hermes runs). Idempotent; safe to re-run.
#
# What it does:
#   1. Installs FailproofAI globally (stable binary path for the Hermes hook).
#   2. Installs the Hermes hook  → writes ~/.hermes/config.yaml (hooks + auto-accept).
#   3. Deploys our MANDI policy  → ~/.failproofai/policies/mandi-policies.mjs (user scope).
#   4. Deploys + enables the mandi-trade plugin → ~/.hermes/plugins/mandi-trade/.
#   5. Prepares the per-session policy store → ~/.mandi/sessions/.
#   6. Writes ~/.mandi/mandi.env with the demo guardrail defaults.
#   7. Starts the FailproofAI dashboard on :8020 (the projector proof screen).
#
# It does NOT touch Hermes' model/provider config or the api_server platform —
# that's yours to enable (see docs/INTEGRATION.md).
set -euo pipefail

# Beta is the ONLY version with Hermes support. npm's `latest` tag is 0.0.12,
# which has NO `--cli hermes` — installing that silently breaks the binding.
# Override FP_SPEC to install from a local tarball instead of npm (unreleased):
#   FP_SPEC=/path/to/failproofai-0.0.13-beta.2.tgz bash setup/bind.sh
FP_VERSION="0.0.13-beta.2"
FP_SPEC="${FP_SPEC:-failproofai@${FP_VERSION}}"
HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

echo "▶ 1/7  Installing failproofai (beta — the only build with Hermes support): ${FP_SPEC}"
npm install -g --ignore-scripts "${FP_SPEC}"

# Guard 1: we actually got the beta, not npm's 0.0.12 'latest'.
inst_ver="$(failproofai --version 2>/dev/null | head -1 | tr -d '[:space:]')"
if [ "$inst_ver" != "$FP_VERSION" ]; then
  echo "✗ Expected failproofai ${FP_VERSION} but got '${inst_ver:-none}'."
  echo "  npm 'latest' is 0.0.12 (no Hermes). Install the beta explicitly or use FP_SPEC=<tarball>."
  exit 1
fi
# Guard 2: this build really supports --cli hermes.
if ! FAILPROOFAI_NO_FIRST_RUN=1 FAILPROOFAI_TELEMETRY_DISABLED=1 failproofai policies --help 2>&1 | grep -q "hermes"; then
  echo "✗ Installed failproofai has no Hermes (--cli hermes) support. Aborting."
  exit 1
fi
echo "  ✓ failproofai ${inst_ver} with Hermes support"

echo "▶ 2/7  Installing the Hermes hook (writes ~/.hermes/config.yaml)…"
FAILPROOFAI_TELEMETRY_DISABLED=1 failproofai policies --install --cli hermes

echo "▶ 3/7  Deploying MANDI policy → ~/.failproofai/policies/…"
mkdir -p "$HOME/.failproofai/policies"
cp "$HERE/policies/mandi-policies.mjs" "$HOME/.failproofai/policies/mandi-policies.mjs"

echo "▶ 4/7  Deploying + enabling the mandi-trade plugin → ~/.hermes/plugins/…"
mkdir -p "$HOME/.hermes/plugins/mandi-trade"
cp "$HERE/hermes/mandi-trade/plugin.yaml" "$HERE/hermes/mandi-trade/__init__.py" \
   "$HOME/.hermes/plugins/mandi-trade/"
hermes plugins enable mandi-trade || \
  echo "   (couldn't auto-enable; add 'mandi-trade' to plugins.enabled in ~/.hermes/config.yaml)"

echo "▶ 5/7  Preparing per-session policy store → ~/.mandi/sessions/…"
mkdir -p "$HOME/.mandi/sessions"

echo "▶ 6/7  Writing demo guardrail defaults → ~/.mandi/mandi.env…"
cat > "$HOME/.mandi/mandi.env" <<'ENV'
# Global fallback guardrail (applies to every agent unless a per-session file
# in ~/.mandi/sessions/<session_id>.json overrides it). These env vars must be
# present in the HERMES GATEWAY's environment, because the hook subprocess
# inherits it. Source this file before launching Hermes:
#     set -a; source ~/.mandi/mandi.env; set +a
export MANDI_DEFAULT_CAP_INR=50
export MANDI_FORBIDDEN_DATA=phone,email
export MANDI_FORBIDDEN_CATEGORIES=crypto,gambling
# Where the mandi-trade plugin forwards trades (teammate's backend). Optional —
# unset means the tools return self-contained results. e.g. http://<backend>:8000
# export MANDI_BACKEND_URL=
ENV

echo "▶ 7/7  Starting FailproofAI dashboard on http://localhost:8020 …"
echo "   (Ctrl-C to stop; or run 'failproofai' yourself when you want the screen.)"
echo ""
echo "✓ Bound. Next:"
echo "   • Relaunch Hermes with the guardrail env:  set -a; source ~/.mandi/mandi.env; set +a; hermes gateway …"
echo "   • Enable Hermes api_server (:8642) + expose 8642 & 8020 over Tailscale — see docs/INTEGRATION.md"
echo "   • Sanity check the hook:  bash $HERE/test/replay.sh"
echo ""
exec failproofai
