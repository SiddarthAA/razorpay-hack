#!/usr/bin/env bash
#
# Replays fake Hermes `pre_tool_call` payloads through the REAL FailproofAI hook
# binary (--cli hermes) and asserts the block/allow decision our policy makes —
# with NO Hermes gateway and NO MANDI app running. This is the fastest possible
# proof that the guardrail works.
#
# Setup once:  npm install --ignore-scripts
# Run:         npm test   (or: bash test/replay.sh)
set -uo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$HERE"

BIN="./node_modules/.bin/failproofai"
if [ ! -x "$BIN" ]; then
  echo "✗ failproofai not installed. Run:  npm install --ignore-scripts"
  exit 1
fi

# Isolated project root so convention discovery finds our policy via the
# payload's cwd — never touches the real ~/.failproofai.
TESTROOT="$(mktemp -d)"
mkdir -p "$TESTROOT/.failproofai/policies"
cp policies/mandi-policies.mjs "$TESTROOT/.failproofai/policies/mandi-policies.mjs"
trap 'rm -rf "$TESTROOT"' EXIT

# Quiet the CLI, and supply the demo defaults the policy falls back to.
export FAILPROOFAI_NO_FIRST_RUN=1
export FAILPROOFAI_TELEMETRY_DISABLED=1
export MANDI_DEFAULT_CAP_INR=50
export MANDI_FORBIDDEN_DATA=phone,email
export MANDI_FORBIDDEN_CATEGORIES=crypto

pass=0; fail=0
for f in test/fixtures/*.json; do
  expect="$(node -e 'const fs=require("fs");const d=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));process.stdout.write(d._expect||"allow")' "$f")"
  payload="$(node -e 'const fs=require("fs");const d=JSON.parse(fs.readFileSync(process.argv[1],"utf8"));delete d._expect;d.cwd=process.argv[2];process.stdout.write(JSON.stringify(d))' "$f" "$TESTROOT")"
  out="$(printf '%s' "$payload" | "$BIN" --hook pre_tool_call --cli hermes 2>/dev/null)"
  if printf '%s' "$out" | grep -q '"decision":"block"\|"action":"block"'; then got=block; else got=allow; fi
  name="$(basename "$f")"
  if [ "$got" = "$expect" ]; then
    printf '  \033[32mPASS\033[0m  %-22s → %s\n' "$name" "$got"
    pass=$((pass+1))
  else
    printf '  \033[31mFAIL\033[0m  %-22s expected=%s got=%s\n        stdout=%s\n' "$name" "$expect" "$got" "$out"
    fail=$((fail+1))
  fi
done

echo "  ────────────────────────────────"
echo "  $pass passed, $fail failed"
[ "$fail" -eq 0 ]
