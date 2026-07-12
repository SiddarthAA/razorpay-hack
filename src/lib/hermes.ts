// Hermes adapter — the SINGLE point where the Next BFF talks to the external
// AI/agent brain. Three tiers so the app is always demoable:
//   1. HERMES_BASE_URL set  -> call the real hosted Hermes service
//   2. ANTHROPIC_API_KEY set -> local Claude brain (great before Hermes is up)
//   3. neither               -> deterministic heuristic mock
//
// ==================== HERMES API CONTRACT (implement this) ====================
// POST {HERMES_BASE_URL}/chat
//   headers: Authorization: Bearer {HERMES_API_KEY}, Content-Type: application/json
//   body: {
//     message: string,
//     history: { role: "user"|"assistant", content: string }[],
//     context: { metrics: MetricsSummary, recentTransactions: TxnSummary[] }
//   }
//   200 -> {
//     reply: string,
//     actions?: { type: "create_payment_link"|"none", amount?: number,
//                 currency?: string, description?: string, customer?: string }[]
//   }
// =============================================================================

import type { AgentAction, AgentResult, ChatMessage, Metrics, Transaction } from "./types";
import { formatINR } from "./format";

export interface AgentContext {
  metrics: Metrics;
  recentTransactions: Transaction[];
}

const BASE_URL = process.env.HERMES_BASE_URL?.replace(/\/$/, "");
const API_KEY = process.env.HERMES_API_KEY;

export function hermesStatus(): "hermes" | "anthropic" | "mock" {
  if (BASE_URL) return "hermes";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  return "mock";
}

function summarize(ctx: AgentContext) {
  const m = ctx.metrics;
  return {
    metrics: {
      totalRevenue: m.totalRevenue,
      totalRevenueFormatted: formatINR(m.totalRevenue),
      totalTransactions: m.totalTransactions,
      successRate: m.successRate,
      avgOrderValue: m.avgOrderValue,
      topMethod: m.methodBreakdown[0]?.label ?? "n/a",
      last14dRevenue: m.revenueSeries.reduce((s, p) => s + p.revenue, 0),
    },
    recentTransactions: ctx.recentTransactions.slice(0, 8).map((t) => ({
      id: t.id, amount: t.amount, method: t.method, status: t.status,
      customer: t.customer, createdAt: t.createdAt,
    })),
  };
}

export async function chat(
  message: string,
  history: ChatMessage[],
  ctx: AgentContext,
): Promise<AgentResult> {
  if (BASE_URL) return chatHermes(message, history, ctx);
  if (process.env.ANTHROPIC_API_KEY) return chatAnthropic(message, history, ctx);
  return chatMock(message, ctx);
}

// ---- Tier 1: real Hermes ----
async function chatHermes(message: string, history: ChatMessage[], ctx: AgentContext): Promise<AgentResult> {
  const res = await fetch(`${BASE_URL}/chat`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(API_KEY ? { Authorization: `Bearer ${API_KEY}` } : {}),
    },
    body: JSON.stringify({ message, history, context: summarize(ctx) }),
    // give a hosted brain some room, but don't hang the UI forever
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`Hermes ${res.status}: ${await res.text().catch(() => "")}`);
  const data = (await res.json()) as { reply?: string; actions?: AgentAction[] };
  return { reply: data.reply ?? "", actions: data.actions ?? [], source: "hermes" };
}

// ---- Tier 2: local Claude brain (stand-in for Hermes) ----
async function chatAnthropic(message: string, history: ChatMessage[], ctx: AgentContext): Promise<AgentResult> {
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
  const s = summarize(ctx);
  const system =
    "You are Hermes, the AI payments copilot for a Razorpay-powered business. " +
    "Answer concisely (2-4 sentences) using the live metrics provided. " +
    "You can create Razorpay payment links via the create_payment_link tool when the user " +
    "asks to collect or charge money. Amounts from the user are in rupees.\n\n" +
    `LIVE METRICS: ${JSON.stringify(s.metrics)}\n` +
    `RECENT TRANSACTIONS: ${JSON.stringify(s.recentTransactions)}`;

  const resp = await client.messages.create({
    model: "claude-opus-4-8",
    max_tokens: 700,
    system,
    tools: [
      {
        name: "create_payment_link",
        description: "Create a Razorpay payment link to collect money from a customer.",
        input_schema: {
          type: "object",
          properties: {
            amount_rupees: { type: "number", description: "Amount to collect, in INR rupees" },
            description: { type: "string", description: "What the payment is for" },
            customer: { type: "string", description: "Customer name or email, if given" },
          },
          required: ["amount_rupees", "description"],
        },
      },
    ],
    messages: [
      ...history.map((h) => ({ role: h.role, content: h.content })),
      { role: "user" as const, content: message },
    ],
  });

  const actions: AgentAction[] = [];
  let reply = "";
  for (const block of resp.content) {
    if (block.type === "text") reply += block.text;
    if (block.type === "tool_use" && block.name === "create_payment_link") {
      const inp = block.input as { amount_rupees: number; description: string; customer?: string };
      actions.push({
        type: "create_payment_link",
        amount: Math.round(inp.amount_rupees * 100),
        currency: "INR",
        description: inp.description,
        customer: inp.customer,
      });
      if (!reply) reply = `Creating a payment link for ${formatINR(Math.round(inp.amount_rupees * 100))} — ${inp.description}.`;
    }
  }
  return { reply: reply.trim() || "Done.", actions, source: "anthropic" };
}

// ---- Tier 3: heuristic mock (no keys needed) ----
function chatMock(message: string, ctx: AgentContext): AgentResult {
  const m = ctx.metrics;
  const q = message.toLowerCase();

  // payment-link intent: "collect/charge/link ... ₹500 / 500 rupees"
  const amountMatch = q.match(/(?:₹|rs\.?\s*|inr\s*)?(\d[\d,]*)\s*(?:rupees|rs|inr)?/);
  if (/(payment link|collect|charge|invoice|bill)/.test(q) && amountMatch) {
    const rupees = parseInt(amountMatch[1].replace(/,/g, ""), 10);
    const desc = "Payment requested via Hermes";
    return {
      reply: `On it — creating a payment link for ${formatINR(rupees * 100)}.`,
      actions: [{ type: "create_payment_link", amount: rupees * 100, currency: "INR", description: desc }],
      source: "mock",
    };
  }
  if (/(revenue|sales|earn|made|income)/.test(q)) {
    return {
      reply: `Total captured revenue is ${formatINR(m.totalRevenue)} across ${m.totalTransactions} transactions. Revenue over the last 7 days is ${m.deltas.revenue >= 0 ? "up" : "down"} ${Math.abs(m.deltas.revenue).toFixed(1)}% vs the prior week.`,
      source: "mock",
    };
  }
  if (/(success|fail|decline)/.test(q)) {
    return { reply: `The current success rate is ${(m.successRate * 100).toFixed(1)}%. That's ${m.deltas.successRate >= 0 ? "improved" : "down"} vs last week.`, source: "mock" };
  }
  if (/(method|upi|card|popular|payment type)/.test(q)) {
    const top = m.methodBreakdown[0];
    return { reply: top ? `${top.label} is your top payment method — ${top.count} payments totalling ${formatINR(top.revenue)}.` : "No payment data yet.", source: "mock" };
  }
  if (/(refund|chargeback)/.test(q)) {
    return { reply: `You've refunded ${formatINR(m.refundedAmount)} so far.`, source: "mock" };
  }
  if (/(average|aov|order value|basket)/.test(q)) {
    return { reply: `Your average order value is ${formatINR(m.avgOrderValue)}.`, source: "mock" };
  }
  return {
    reply:
      "I'm Hermes, your payments copilot. Ask me things like “What's my revenue this week?”, “Which payment method is most popular?”, or “Create a payment link for ₹2000 for onboarding”.",
    source: "mock",
  };
}
