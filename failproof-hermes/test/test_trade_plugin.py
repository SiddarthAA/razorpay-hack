#!/usr/bin/env python3
"""Standalone check of the mandi-trade Hermes plugin — no Hermes install needed.

Stubs Hermes' `tools.registry` module and a fake PluginContext, imports the
plugin, and asserts:
  • both tools register under the `mandi` toolset with valid schemas,
  • tool names match the FailproofAI policy's TRADE_TOOLS,
  • handlers return sane JSON for barter / cash / invalid-settle.

Run: python3 test/test_trade_plugin.py
"""
import importlib.util
import json
import sys
import types
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
PLUGIN_DIR = HERE / "hermes" / "mandi-trade"

# --- stub `tools.registry` (what the plugin imports) ----------------------
_tools_pkg = types.ModuleType("tools")
_registry = types.ModuleType("tools.registry")
_registry.tool_result = lambda data=None, **kw: json.dumps(data if data is not None else kw)
_registry.tool_error = lambda message, **extra: json.dumps({"error": str(message), **extra})
_tools_pkg.registry = _registry
sys.modules["tools"] = _tools_pkg
sys.modules["tools.registry"] = _registry

# --- import the plugin's __init__.py as a module --------------------------
spec = importlib.util.spec_from_file_location("mandi_trade", PLUGIN_DIR / "__init__.py")
plugin = importlib.util.module_from_spec(spec)
spec.loader.exec_module(plugin)


class FakeCtx:
    def __init__(self):
        self.registered = {}

    def register_tool(self, name, toolset, schema, handler, **kw):
        self.registered[name] = {"toolset": toolset, "schema": schema, "handler": handler}


def main():
    failures = []

    def check(cond, label):
        print(f"  {'PASS' if cond else 'FAIL'}  {label}")
        if not cond:
            failures.append(label)

    ctx = FakeCtx()
    plugin.register(ctx)

    check(set(ctx.registered) == {"propose_trade", "settle_payment"}, "registers propose_trade + settle_payment")
    for name, entry in ctx.registered.items():
        s = entry["schema"]
        check(entry["toolset"] == "mandi", f"{name}: toolset=mandi")
        check(s.get("name") == name, f"{name}: schema.name matches")
        props = s.get("parameters", {}).get("properties", {})
        check({"amount_inr", "counterparty", "category", "shares_data"} <= set(props), f"{name}: has trade params")
        check(s["parameters"].get("required") == ["amount_inr", "counterparty"], f"{name}: required fields")

    # These names MUST match TRADE_TOOLS in policies/mandi-policies.mjs
    policy_src = (HERE / "policies" / "mandi-policies.mjs").read_text()
    for name in ("propose_trade", "settle_payment"):
        check(f'"{name}"' in policy_src, f"policy gates {name}")

    # Handler behaviour (no MANDI_BACKEND_URL → self-contained results)
    barter = json.loads(ctx.registered["propose_trade"]["handler"]({"amount_inr": 0, "counterparty": "Neha"}))
    check(barter.get("kind") == "barter" and barter.get("success"), "propose_trade(0) → barter")

    cash = json.loads(ctx.registered["settle_payment"]["handler"]({"amount_inr": 50, "counterparty": "Priya"}))
    check(cash.get("kind") == "cash" and cash.get("amount_inr") == 50, "settle_payment(50) → cash ₹50")

    bad = json.loads(ctx.registered["settle_payment"]["handler"]({"amount_inr": 0, "counterparty": "X"}))
    check("error" in bad, "settle_payment(0) → error (use propose_trade)")

    print("  " + "-" * 32)
    if failures:
        print(f"  {len(failures)} FAILED")
        sys.exit(1)
    print("  all passed")


if __name__ == "__main__":
    main()
