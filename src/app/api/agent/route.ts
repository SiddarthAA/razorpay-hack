import { NextResponse } from "next/server";
import { chat } from "@/lib/hermes";
import { computeMetrics, getTransactions } from "@/lib/data";
import { createPaymentLink } from "@/lib/razorpay";
import { formatINR } from "@/lib/format";
import type { ChatMessage } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const message: string = (body.message ?? "").toString().slice(0, 2000);
    const history: ChatMessage[] = Array.isArray(body.history) ? body.history.slice(-8) : [];
    if (!message.trim()) return NextResponse.json({ error: "Empty message" }, { status: 400 });

    const ctx = { metrics: computeMetrics(), recentTransactions: getTransactions().slice(0, 10) };
    const result = await chat(message, history, ctx);

    // The BFF executes safe agent actions (Razorpay secrets never leave here).
    const executed: { type: string; summary: string; url?: string }[] = [];
    for (const action of result.actions ?? []) {
      if (action.type === "create_payment_link" && action.amount) {
        const link = await createPaymentLink(
          action.amount,
          action.description ?? "Payment via Hermes",
          action.customer ? { name: action.customer } : undefined,
        );
        executed.push({
          type: "payment_link",
          summary: `Payment link for ${formatINR(action.amount)}${link.simulated ? " (simulated)" : ""}`,
          url: link.url,
        });
      }
    }

    return NextResponse.json({ ...result, executed });
  } catch (err) {
    console.error("agent error", err);
    return NextResponse.json(
      { reply: "Sorry — I hit an error reaching the brain. Try again.", source: "mock", error: true },
      { status: 200 },
    );
  }
}
