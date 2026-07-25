/**
 * MANDI × FailproofAI — per-user trade guardrail (convention policy).
 *
 * Discovered automatically by FailproofAI because the filename matches
 * `*policies.{js,mjs,ts}`. Deployed to `~/.failproofai/policies/` (user scope)
 * so it applies to the Hermes gateway regardless of its working directory.
 *
 * Enforcement lives OUTSIDE the model: FailproofAI runs this on Hermes'
 * `pre_tool_call` hook, so a prompt-injected brief can't talk its way past a
 * spend cap. The proposed `amount_inr` comes from the agent's tool args (that's
 * the thing being checked); the CAP and forbidden lists come from a TRUSTED
 * side channel keyed by session_id — never from model-controlled input.
 *
 * Trusted side channel (written by the MANDI backend when it starts a session):
 *   ~/.mandi/sessions/<session_id>.json
 *   { "max_spend_inr": 50, "forbidden_data": ["phone","email"],
 *     "forbidden_categories": ["crypto"] }
 *
 * Fallback defaults (env, for the demo / sessions with no per-user file):
 *   MANDI_DEFAULT_CAP_INR         e.g. "50"
 *   MANDI_FORBIDDEN_DATA          comma list, e.g. "phone,email"
 *   MANDI_FORBIDDEN_CATEGORIES    comma list, e.g. "crypto,gambling"
 *
 * Decisions: deny(reason) → Hermes blocks the tool and feeds `reason` back to
 * the agent, which re-proposes a cheaper / compliant trade. That deny→retry
 * loop IS the "policy fired → agent renegotiated ₹200 → ₹50" beat — done
 * natively (Hermes has no actionable `instruct` channel; see policy notes).
 */
import { customPolicies, deny, allow } from "failproofai";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { homedir } from "node:os";

/** Tool names that represent a value-moving action we must gate. Keep in sync
 *  with the Hermes trade skill (failproof-hermes/hermes/…). Hermes passes
 *  unknown tool names through unchanged, so these match verbatim. */
const TRADE_TOOLS = new Set(["settle_payment", "propose_trade", "pay"]);

function envList(name) {
  const raw = process.env[name];
  if (!raw) return [];
  return raw.split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
}

function envInt(name) {
  const raw = process.env[name];
  if (raw == null || raw === "") return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}

/** Read the trusted per-session policy written by the backend. Missing/corrupt
 *  → {} (we then fall back to env defaults). This file is NEVER written by the
 *  model — only by the MANDI backend — which is what makes it trustworthy. */
function loadSessionPolicy(sessionId) {
  if (!sessionId) return {};
  try {
    const p = resolve(homedir(), ".mandi", "sessions", `${sessionId}.json`);
    return JSON.parse(readFileSync(p, "utf8")) || {};
  } catch {
    return {};
  }
}

function asList(v) {
  return Array.isArray(v) ? v.map((x) => String(x).toLowerCase()) : [];
}

customPolicies.add({
  name: "mandi-user-policy",
  description: "Enforces per-user spend caps and data/category limits on agent-brokered trades.",
  match: { events: ["PreToolUse"] },
  fn: async (ctx) => {
    const tool = ctx.toolName || "";
    if (!TRADE_TOOLS.has(tool)) return allow();

    const t = ctx.toolInput || {};
    const sp = loadSessionPolicy(ctx.session?.sessionId);

    // Resolve policy: trusted session file wins, else env default, else unset.
    const cap = sp.max_spend_inr ?? envInt("MANDI_DEFAULT_CAP_INR");
    const forbiddenData =
      (sp.forbidden_data && asList(sp.forbidden_data)) || envList("MANDI_FORBIDDEN_DATA");
    const forbiddenCats =
      (sp.forbidden_categories && asList(sp.forbidden_categories)) ||
      envList("MANDI_FORBIDDEN_CATEGORIES");

    const amount = Number(t.amount_inr ?? 0) || 0;
    const shares = asList(t.shares_data);
    const category = String(t.category ?? "").toLowerCase();

    // 1) Forbidden data leak — hard block, no renegotiation of what's shared.
    const leaked = shares.filter((d) => forbiddenData.includes(d));
    if (leaked.length) {
      return deny(
        `This trade would share ${leaked.join(", ")}, which the user's policy forbids. ` +
          `Re-draft it to share none of: ${forbiddenData.join(", ")}.`,
      );
    }

    // 2) Forbidden category — hard block.
    if (forbiddenCats.length && forbiddenCats.some((c) => category.includes(c))) {
      return deny(
        `Category "${category}" is off-limits for this user. Propose a different kind of trade.`,
      );
    }

    // 3) Spend cap — block and instruct a renegotiation (drives the ₹200→₹50 beat).
    if (cap != null && amount > cap) {
      return deny(
        `₹${amount} exceeds the user's cap of ₹${cap}. ` +
          `Renegotiate to ₹${cap} or less, or make it an even barter (amount_inr: 0).`,
      );
    }

    return allow();
  },
});
