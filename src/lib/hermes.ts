// Hermes adapter — the single point where xcty talks to the external
// ingest/match agent brain. In the base this is a STUB: matching logic is
// deferred, so it returns the seeded matches. When HERMES_BASE_URL is set it
// calls the real service.
//
// ==================== HERMES CONTRACT (implement on the server) ==============
// POST {HERMES_BASE_URL}/ingest
//   body: { event_id, profiles: Profile[] }  -> { batch_id }
// POST {HERMES_BASE_URL}/matches
//   body: { event_id, profile_id }
//   -> { matches: { other_profile_id, score, rationale,
//                   suggested_action: { type, label, amount_paise?, description? } }[] }
// =============================================================================

import type { MatchResult, Profile } from "./types";

const BASE_URL = process.env.HERMES_BASE_URL?.replace(/\/$/, "");
const API_KEY = process.env.HERMES_API_KEY;

export function hermesStatus(): "hermes" | "stub" {
  return BASE_URL ? "hermes" : "stub";
}

function headers() {
  return {
    "Content-Type": "application/json",
    ...(API_KEY ? { Authorization: `Bearer ${API_KEY}` } : {}),
  };
}

/** Push the current attendee batch to Hermes for processing. No-op in stub mode. */
export async function ingest(eventId: string, profiles: Profile[]): Promise<{ batchId: string | null }> {
  if (!BASE_URL) return { batchId: null };
  const res = await fetch(`${BASE_URL}/ingest`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ event_id: eventId, profiles }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`Hermes ingest ${res.status}`);
  const data = await res.json();
  return { batchId: data.batch_id ?? null };
}

/**
 * Fetch matches for a profile. In stub mode the caller falls back to seeded
 * matches (see /api/matches), so this only calls out when Hermes is live.
 */
export async function getMatches(eventId: string, profileId: string): Promise<MatchResult[] | null> {
  if (!BASE_URL) return null; // caller uses seeded matches
  const res = await fetch(`${BASE_URL}/matches`, {
    method: "POST",
    headers: headers(),
    body: JSON.stringify({ event_id: eventId, profile_id: profileId }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`Hermes matches ${res.status}`);
  const data = await res.json();
  return (data.matches ?? []) as MatchResult[];
}

export interface GuardVerdict {
  allowed: boolean;
  decision: "allow" | "renegotiated" | "deny";
  /** Amount to actually charge — capped to the user's limit if it was over. */
  amountPaise: number;
  reason: string;
}

/**
 * FailproofAI guardrail on a proposed payment — enforced OUTSIDE the model, via
 * the brain's fast /guard endpoint (no LLM, ~1s). Over-limit payments come back
 * `renegotiated` with amountPaise capped to the user's limit; data/category
 * breaches come back `allowed:false`. Fail-open (allow) when HERMES_BASE_URL is
 * unset or the brain is unreachable, so checkout never hard-breaks.
 */
export async function guardPayment(
  amountPaise: number,
  spendLimitPaise?: number,
  extra?: { sharesData?: string[]; category?: string },
): Promise<GuardVerdict> {
  if (!BASE_URL) return { allowed: true, decision: "allow", amountPaise, reason: "" };
  try {
    const res = await fetch(`${BASE_URL}/guard`, {
      method: "POST",
      headers: headers(),
      body: JSON.stringify({
        amount_paise: amountPaise,
        spend_limit_paise: spendLimitPaise,
        shares_data: extra?.sharesData ?? [],
        category: extra?.category ?? "",
      }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return { allowed: true, decision: "allow", amountPaise, reason: "" };
    const d = await res.json();
    return {
      allowed: Boolean(d.allowed),
      decision: (d.decision ?? "allow") as GuardVerdict["decision"],
      amountPaise: typeof d.amount_paise === "number" ? d.amount_paise : amountPaise,
      reason: d.reason ?? "",
    };
  } catch {
    return { allowed: true, decision: "allow", amountPaise, reason: "" };
  }
}
