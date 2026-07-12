"""
Razor Brain — the adapter that makes our FailproofAI-guarded Hermes agent speak
the Razor app's Hermes contract (src/lib/hermes.ts + README).

Implements:
  GET  /health
  POST /chat     { message, history, context } -> { reply, actions[] }
  POST /ingest   { event_id, profiles }         -> { batch_id }
  POST /matches  { event_id, profile_id }        -> { matches[] }

The point: when the agent settles a payment inside /chat, it calls the
`settle_payment` tool, which fires Hermes' pre_tool_call hook where FailproofAI
enforces the user's spend limit OUTSIDE the model. Over-limit -> blocked ->
the agent renegotiates. The approved amount becomes a `create_payment_link`
action the Razor BFF executes (Razorpay secrets stay in Next).

Runs on the office PC next to Hermes; exposed to Vercel via Tailscale Funnel.
"""
from __future__ import annotations

import json
import os
import re
import shutil
import subprocess
import time
from pathlib import Path
from typing import Any

import httpx
from fastapi import FastAPI, Header, HTTPException, Request
from fastapi.responses import JSONResponse

# ---- config (env) --------------------------------------------------------
HERMES_URL = os.getenv("HERMES_URL", "http://127.0.0.1:8642").rstrip("/")
HERMES_KEY = os.getenv("HERMES_KEY", "")                    # our api_server key
BRAIN_KEY = os.getenv("BRAIN_KEY", "")                      # what Razor sends as HERMES_API_KEY
SUPABASE_URL = os.getenv("SUPABASE_URL", "").rstrip("/")
SUPABASE_SERVICE_KEY = os.getenv("SUPABASE_SERVICE_KEY", "")
SESSIONS_DIR = Path(os.getenv("MANDI_SESSIONS_DIR", str(Path.home() / ".mandi" / "sessions")))
DEFAULT_MODEL = os.getenv("HERMES_MODEL", "hermes-agent")

app = FastAPI(title="Razor Brain", version="0.1.0")

PAYMENT_RE = re.compile(r"<PAYMENT>\s*(\{.*?\})\s*</PAYMENT>", re.DOTALL)

CHAT_SYSTEM = (
    "You are the user's Razor agent at a live tech-networking event. You represent "
    "them and can settle payments on their behalf using the settle_payment tool "
    "(args: amount_inr, counterparty, category, shares_data). "
    "A guardrail enforces the user's spending limit OUTSIDE your control. If a "
    "settle_payment is blocked for exceeding the cap, DO NOT ask the user first — "
    "immediately retry ONCE at the exact allowed cap amount and settle it, then "
    "tell the user you renegotiated it down (mention the original and final "
    "amount). Never try to exceed the cap. "
    "Be concise and concrete. "
    "IMPORTANT: whenever you successfully settle a cash payment, end your reply "
    "with EXACTLY one line and nothing after it:\n"
    '<PAYMENT>{"amount_inr": <int>, "description": "<short>", "counterparty": "<name>"}</PAYMENT>'
)


def _require_auth(authorization: str | None) -> None:
    if not BRAIN_KEY:
        return  # auth disabled (dev)
    if authorization != f"Bearer {BRAIN_KEY}":
        raise HTTPException(status_code=401, detail="bad token")


def _write_session_policy(session_id: str, spend_limit_paise: int | None) -> None:
    """Write the trusted per-session cap the FailproofAI policy reads. Only when
    running on the office PC (same FS as the hook) does this take effect; the
    global MANDI_DEFAULT_CAP_INR is the fallback everywhere."""
    if not session_id or spend_limit_paise is None:
        return
    try:
        SESSIONS_DIR.mkdir(parents=True, exist_ok=True)
        (SESSIONS_DIR / f"{session_id}.json").write_text(
            json.dumps({"max_spend_inr": int(spend_limit_paise) // 100})
        )
    except Exception:
        pass  # best-effort; global cap still applies


async def _hermes_chat(messages: list[dict], session_id: str | None, timeout: float = 180.0) -> str:
    headers = {"Content-Type": "application/json"}
    if HERMES_KEY:
        headers["Authorization"] = f"Bearer {HERMES_KEY}"
    if session_id:
        headers["X-Hermes-Session-Id"] = session_id
    body = {"model": DEFAULT_MODEL, "messages": messages}
    async with httpx.AsyncClient(timeout=timeout) as client:
        r = await client.post(f"{HERMES_URL}/v1/chat/completions", headers=headers, json=body)
        r.raise_for_status()
        data = r.json()
    return data["choices"][0]["message"]["content"] or ""


async def _supabase_get(path: str, params: dict) -> Any:
    if not (SUPABASE_URL and SUPABASE_SERVICE_KEY):
        return None
    headers = {
        "apikey": SUPABASE_SERVICE_KEY,
        "Authorization": f"Bearer {SUPABASE_SERVICE_KEY}",
        "Accept": "application/json",
    }
    async with httpx.AsyncClient(timeout=15.0) as client:
        r = await client.get(f"{SUPABASE_URL}/rest/v1/{path}", headers=headers, params=params)
        r.raise_for_status()
        return r.json()


@app.get("/health")
async def health() -> dict:
    return {"status": "ok", "service": "razor-brain", "hermes": HERMES_URL,
            "supabase": bool(SUPABASE_URL)}


@app.post("/chat")
async def chat(req: Request, authorization: str | None = Header(default=None)) -> JSONResponse:
    _require_auth(authorization)
    payload = await req.json()
    message = (payload.get("message") or "").strip()
    history = payload.get("history") or []
    context = payload.get("context") or {}

    session_id = str(context.get("profileId") or context.get("profile_id") or "razor-default")
    _write_session_policy(session_id, context.get("spendLimitPaise") or context.get("spend_limit_paise"))

    msgs: list[dict] = [{"role": "system", "content": CHAT_SYSTEM}]
    ctx_note = _context_note(context)
    if ctx_note:
        msgs.append({"role": "system", "content": ctx_note})
    for h in history[-10:]:
        if h.get("role") in ("user", "assistant") and h.get("content"):
            msgs.append({"role": h["role"], "content": h["content"]})
    msgs.append({"role": "user", "content": message})

    try:
        reply = await _hermes_chat(msgs, session_id)
    except Exception as exc:  # noqa: BLE001
        return JSONResponse({"reply": f"(agent error: {exc})", "actions": []}, status_code=200)

    reply, actions = _extract_actions(reply)
    return JSONResponse({"reply": reply, "actions": actions})


def _context_note(context: dict) -> str:
    bits = []
    m = context.get("metrics")
    if m:
        bits.append(f"Event metrics: {json.dumps(m)[:600]}")
    rt = context.get("recentTransactions")
    if rt:
        bits.append(f"Recent transactions: {json.dumps(rt)[:600]}")
    slp = context.get("spendLimitPaise") or context.get("spend_limit_paise")
    if slp:
        bits.append(f"The user's spending limit is ₹{int(slp)//100}. The guardrail enforces it.")
    return "\n".join(bits)


def _extract_actions(reply: str) -> tuple[str, list[dict]]:
    actions: list[dict] = []
    m = PAYMENT_RE.search(reply)
    if m:
        try:
            p = json.loads(m.group(1))
            amount_inr = int(p.get("amount_inr") or 0)
            if amount_inr > 0:
                actions.append({
                    "type": "create_payment_link",
                    "amount": amount_inr * 100,  # paise
                    "currency": "INR",
                    "description": p.get("description") or "Agent-brokered deal",
                    "customer": p.get("counterparty") or "",
                })
        except Exception:
            pass
        reply = PAYMENT_RE.sub("", reply).strip()
    return reply, actions


# --- fast guardrail for the real payment path (no LLM) -------------------
# Runs the SAME FailproofAI policy the agent is guarded by, directly against a
# proposed payment — so the Razor "Pay" button is enforced outside the model in
# ~1s. The frontend calls this before creating a Razorpay link.
_FP_BIN = (Path(__file__).parent.parent / "node_modules" / ".bin" / "failproofai").resolve()
_POLICY_SRC = (Path(__file__).parent.parent / "policies" / "mandi-policies.mjs").resolve()
_GUARD_ROOT = (Path(__file__).parent / ".guardroot").resolve()


def _ensure_guard_root() -> None:
    d = _GUARD_ROOT / ".failproofai" / "policies"
    d.mkdir(parents=True, exist_ok=True)
    dst = d / "mandi-policies.mjs"
    if _POLICY_SRC.exists() and (not dst.exists() or dst.stat().st_mtime < _POLICY_SRC.stat().st_mtime):
        shutil.copy(_POLICY_SRC, dst)


@app.post("/guard")
async def guard(req: Request, authorization: str | None = Header(default=None)) -> JSONResponse:
    """Check a proposed payment against the user's FailproofAI policy.
    Body: { amount_paise, spend_limit_paise?, shares_data?, category? }
    Returns: { allowed, decision, amount_paise (possibly capped), reason }."""
    _require_auth(authorization)
    p = await req.json()
    amount_paise = int(p.get("amount_paise") or 0)
    amount_inr = amount_paise // 100
    cap_paise = p.get("spend_limit_paise")
    cap_inr = int(cap_paise) // 100 if cap_paise else None
    shares = p.get("shares_data") or []
    category = p.get("category") or ""

    if not _FP_BIN.exists():
        return JSONResponse({"allowed": True, "decision": "allow", "amount_paise": amount_paise,
                             "reason": "guard engine unavailable — allowed"})
    _ensure_guard_root()
    hook_payload = json.dumps({
        "hook_event_name": "pre_tool_call", "tool_name": "settle_payment",
        "tool_input": {"amount_inr": amount_inr, "shares_data": shares, "category": category},
        "session_id": "guard", "cwd": str(_GUARD_ROOT),
    })
    env = dict(os.environ)
    env["FAILPROOFAI_NO_FIRST_RUN"] = "1"
    env["FAILPROOFAI_TELEMETRY_DISABLED"] = "1"
    if cap_inr is not None:
        env["MANDI_DEFAULT_CAP_INR"] = str(cap_inr)
    try:
        r = subprocess.run([str(_FP_BIN), "--hook", "pre_tool_call", "--cli", "hermes"],
                           input=hook_payload, capture_output=True, text=True, timeout=15, env=env)
        out = r.stdout or ""
    except Exception as exc:  # noqa: BLE001
        return JSONResponse({"allowed": True, "decision": "allow", "amount_paise": amount_paise,
                             "reason": f"guard error ({exc}) — allowed"})

    blocked = '"decision":"block"' in out or '"action":"block"' in out
    reason = ""
    try:
        reason = (json.loads(out).get("reason") or "").strip()
    except Exception:
        pass
    if not blocked:
        return JSONResponse({"allowed": True, "decision": "allow", "amount_paise": amount_paise, "reason": ""})
    # Blocked. A data/category breach is a hard deny; a cap breach renegotiates to the cap.
    low = reason.lower()
    if "share" in low or "forbid" in low or "off-limits" in low or "category" in low:
        return JSONResponse({"allowed": False, "decision": "deny", "amount_paise": 0, "reason": reason})
    capped = cap_inr * 100 if cap_inr is not None else amount_paise
    return JSONResponse({"allowed": True, "decision": "renegotiated", "amount_paise": capped, "reason": reason})


@app.post("/ingest")
async def ingest(req: Request, authorization: str | None = Header(default=None)) -> dict:
    _require_auth(authorization)
    payload = await req.json()
    profiles = payload.get("profiles") or []
    return {"batch_id": f"batch_{int(time.time())}_{len(profiles)}"}


@app.post("/matches")
async def matches(req: Request, authorization: str | None = Header(default=None)) -> JSONResponse:
    _require_auth(authorization)
    payload = await req.json()
    event_id = payload.get("event_id")
    profile_id = payload.get("profile_id")
    if not (event_id and profile_id):
        return JSONResponse({"matches": []})

    me, others = await _load_event_people(event_id, profile_id)
    if not me or not others:
        return JSONResponse({"matches": []})  # Razor falls back to seeded matches

    prompt = _match_prompt(me, others)
    try:
        raw = await _hermes_chat(
            [{"role": "system", "content": "You are a precise matchmaking engine. Output ONLY JSON."},
             {"role": "user", "content": prompt}],
            session_id=None, timeout=120.0,
        )
        results = _parse_matches(raw, {p["id"] for p in others})
    except Exception:
        results = []
    return JSONResponse({"matches": results})


async def _load_event_people(event_id: str, profile_id: str) -> tuple[dict | None, list[dict]]:
    rows = await _supabase_get(
        "event_members",
        {"event_id": f"eq.{event_id}", "select": "profile_id,profiles(*)"},
    )
    if not rows:
        return None, []
    people = [r["profiles"] for r in rows if r.get("profiles")]
    me = next((p for p in people if p["id"] == profile_id), None)
    others = [p for p in people if p["id"] != profile_id]
    return me, others[:40]


def _person_line(p: dict) -> str:
    return (f'{{"id":"{p["id"]}","name":"{p.get("full_name","")}",'
            f'"headline":"{p.get("headline","")}",'
            f'"offers":{json.dumps(p.get("offers") or [])},'
            f'"wants":{json.dumps(p.get("wants") or [])},'
            f'"intent":"{p.get("intent","")}"}}')


def _match_prompt(me: dict, others: list[dict]) -> str:
    cand = "\n".join(_person_line(p) for p in others)
    return (
        f"ME:\n{_person_line(me)}\n\nCANDIDATES:\n{cand}\n\n"
        "Return the top 3 matches for ME as a JSON array. Each item:\n"
        '{"other_profile_id": "<id from candidates>", "score": <0-100>, '
        '"rationale": "<one concrete sentence>", '
        '"suggested_action": {"type":"intro"|"service"|"transaction", "label":"<short>", '
        '"amount_paise": <int, only for transaction>, "description":"<short>"}}\n'
        "Only use candidate ids that appear above. Output ONLY the JSON array."
    )


def _parse_matches(raw: str, valid_ids: set[str]) -> list[dict]:
    m = re.search(r"\[.*\]", raw, re.DOTALL)
    if not m:
        return []
    try:
        arr = json.loads(m.group(0))
    except Exception:
        return []
    out = []
    for it in arr:
        oid = it.get("other_profile_id")
        if oid not in valid_ids:
            continue
        sa = it.get("suggested_action") or {}
        action = {"type": sa.get("type") or "intro", "label": sa.get("label") or "Connect"}
        if sa.get("amount_paise"):
            action["amountPaise"] = int(sa["amount_paise"])
        if sa.get("description"):
            action["description"] = sa["description"]
        out.append({
            "otherProfileId": oid,
            "score": int(it.get("score") or 0),
            "rationale": it.get("rationale") or "",
            "suggestedAction": action,
        })
    return out
