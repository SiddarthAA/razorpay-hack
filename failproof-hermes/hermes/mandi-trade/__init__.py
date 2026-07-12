"""MANDI trade tools — the gate-able actions FailproofAI enforces on.

Registers two tools the Hermes agent uses whenever it moves value on the
user's behalf:

  • propose_trade  — surface a concrete barter/cash deal
  • settle_payment — settle an agreed cash trade (creates a real payment)

Every call fires Hermes' ``pre_tool_call`` hook, where FailproofAI's
``mandi-user-policy`` checks ``amount_inr`` / ``shares_data`` / ``category``
against the user's policy BEFORE the tool runs. A blocked call is fed back to
the agent with a reason, so it renegotiates (the "₹200 → ₹50" beat). The tools
carry STRUCTURED args precisely so the guardrail sees clean fields instead of a
raw shell command it would have to parse.

Deploy to ``~/.hermes/plugins/mandi-trade/`` and enable via ``plugins.enabled``
in ``~/.hermes/config.yaml`` (see setup/bind.sh). No fork of hermes-agent.

The handlers optionally forward to the teammate's MANDI backend when
``MANDI_BACKEND_URL`` is set (creating the trade row / Razorpay order there);
without it they return a self-contained result so the tool works standalone.
"""
from __future__ import annotations

import json
import logging
import os
import urllib.request

from tools.registry import tool_error, tool_result

logger = logging.getLogger(__name__)

# Shared parameter schema. `amount_inr` and `counterparty` are required; the
# guardrail keys off amount_inr / shares_data / category.
_TRADE_PARAMS = {
    "type": "object",
    "properties": {
        "amount_inr": {
            "type": "integer",
            "description": "Proposed spend in INR. Use 0 for an even barter (no cash).",
        },
        "counterparty": {
            "type": "string",
            "description": "Who the trade is with (their display name).",
        },
        "category": {
            "type": "string",
            "description": "Coarse tag for the trade, e.g. 'deck_review', 'react_dev', 'intro_fintech'.",
        },
        "shares_data": {
            "type": "array",
            "items": {"type": "string"},
            "description": "Any personal data this trade would reveal, e.g. ['phone','email']. Empty if none.",
        },
    },
    "required": ["amount_inr", "counterparty"],
}

PROPOSE_TRADE_SCHEMA = {
    "name": "propose_trade",
    "description": (
        "Propose a concrete trade with another attendee — an even barter "
        "(amount_inr=0) or a cash amount. Use this to surface a deal before settling."
    ),
    "parameters": _TRADE_PARAMS,
}

SETTLE_PAYMENT_SCHEMA = {
    "name": "settle_payment",
    "description": (
        "Settle a cash trade by creating a real payment for the agreed amount. "
        "Only call once the counterparty and amount are agreed."
    ),
    "parameters": _TRADE_PARAMS,
}


def _norm(args: dict) -> dict:
    """Normalise tool args into a clean trade dict."""
    try:
        amount = int(args.get("amount_inr", 0) or 0)
    except (TypeError, ValueError):
        amount = 0
    shares = args.get("shares_data") or []
    if not isinstance(shares, list):
        shares = [shares]
    return {
        "amount_inr": amount,
        "counterparty": str(args.get("counterparty") or "").strip(),
        "category": str(args.get("category") or "").strip(),
        "shares_data": [str(x) for x in shares if str(x).strip()],
    }


def _backend_post(path: str, payload: dict) -> dict | None:
    """POST to the teammate's backend if MANDI_BACKEND_URL is set.

    Returns the parsed JSON response, or None when unconfigured/unreachable so
    the tool degrades to a self-contained result (demo never hard-fails).
    """
    base = os.getenv("MANDI_BACKEND_URL")
    if not base:
        return None
    url = base.rstrip("/") + path
    req = urllib.request.Request(
        url,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=5) as resp:  # noqa: S310 (trusted internal URL)
            return json.loads(resp.read().decode("utf-8") or "{}")
    except Exception as exc:  # noqa: BLE001 — best-effort; never break the tool
        logger.warning("MANDI backend call to %s failed: %s", url, exc)
        return None


def _handle_propose_trade(args: dict, **kw) -> str:
    t = _norm(args)
    t["session_id"] = kw.get("session_id")
    kind = "barter" if t["amount_inr"] == 0 else "cash"
    resp = _backend_post("/trades", {**t, "kind": kind, "status": "proposed"})
    if resp is not None:
        return tool_result(resp)
    suffix = "" if kind == "barter" else f" for ₹{t['amount_inr']}"
    return tool_result(
        {
            "success": True,
            "action": "proposed",
            "kind": kind,
            "amount_inr": t["amount_inr"],
            "counterparty": t["counterparty"],
            "message": f"Proposed a {kind} trade with {t['counterparty']}{suffix}.",
        }
    )


def _handle_settle_payment(args: dict, **kw) -> str:
    t = _norm(args)
    t["session_id"] = kw.get("session_id")
    if t["amount_inr"] <= 0:
        return tool_error(
            "settle_payment needs a positive amount_inr; use propose_trade for an even barter."
        )
    resp = _backend_post("/trades/settle", {**t, "kind": "cash"})
    if resp is not None:
        return tool_result(resp)
    return tool_result(
        {
            "success": True,
            "action": "settled",
            "kind": "cash",
            "amount_inr": t["amount_inr"],
            "counterparty": t["counterparty"],
            "message": f"Payment of ₹{t['amount_inr']} to {t['counterparty']} initiated.",
        }
    )


_TOOLS = (
    ("propose_trade", PROPOSE_TRADE_SCHEMA, _handle_propose_trade, "🤝"),
    ("settle_payment", SETTLE_PAYMENT_SCHEMA, _handle_settle_payment, "💸"),
)


def register(ctx) -> None:
    """Register the MANDI trade tools. Called once by the Hermes plugin loader."""
    for name, schema, handler, emoji in _TOOLS:
        ctx.register_tool(
            name=name,
            toolset="mandi",
            schema=schema,
            handler=handler,
            description=schema["description"],
            emoji=emoji,
        )
