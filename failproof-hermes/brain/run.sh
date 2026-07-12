#!/usr/bin/env bash
# Set up the venv (first run) and start the Razor Brain adapter.
set -euo pipefail
HERE="$(cd "$(dirname "$0")" && pwd)"
cd "$HERE"
[ -d .venv ] || python3 -m venv .venv
./.venv/bin/pip -q install -r requirements.txt
exec ./.venv/bin/uvicorn app:app --host 0.0.0.0 --port "${PORT:-8790}"
