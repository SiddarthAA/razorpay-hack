import { NextResponse } from "next/server";
import { addTransaction, getProfile, getSettings, getTransactions } from "@/lib/data";
import { createPaymentLink } from "@/lib/razorpay";
import { guardPayment } from "@/lib/hermes";
import type { Transaction } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ transactions: getTransactions() });
}

// Create a deal with another attendee: generates a Razorpay payment link and
// records a pending transaction.
export async function POST(req: Request) {
  const { toProfileId, amountPaise, description } = await req.json().catch(() => ({}));
  const counterparty = toProfileId ? getProfile(toProfileId) : undefined;
  if (!counterparty) return NextResponse.json({ error: "Unknown counterparty" }, { status: 400 });
  if (!amountPaise || amountPaise < 100) {
    return NextResponse.json({ error: "Invalid amount (min ₹1)" }, { status: 400 });
  }

  // FailproofAI guardrail — enforce the user's spend limit OUTSIDE the model.
  // Over-limit payments are renegotiated down to the cap; forbidden ones blocked.
  const spendLimitPaise = getSettings().spendLimitPaise;
  const verdict = await guardPayment(amountPaise, spendLimitPaise);
  if (!verdict.allowed) {
    return NextResponse.json(
      { error: verdict.reason || "Blocked by your FailproofAI policy" },
      { status: 403 },
    );
  }
  const finalAmountPaise = verdict.amountPaise; // capped to the limit if it was over
  const baseDesc = description || `Deal with ${counterparty.fullName}`;
  const finalDesc =
    verdict.decision === "renegotiated"
      ? `${baseDesc} · FailproofAI renegotiated ₹${amountPaise / 100}→₹${finalAmountPaise / 100}`
      : baseDesc;

  const link = await createPaymentLink(finalAmountPaise, finalDesc, {
    name: counterparty.fullName,
  });

  const txn: Transaction = {
    id: `txn_${Date.now().toString(36).toUpperCase()}`,
    direction: "outgoing",
    counterparty,
    amountPaise: finalAmountPaise,
    description: finalDesc,
    status: "pending",
    paymentUrl: link.url,
    createdAt: new Date().toISOString(),
  };
  addTransaction(txn);
  return NextResponse.json({
    transaction: txn,
    guard: {
      decision: verdict.decision,
      reason: verdict.reason,
      originalAmountPaise: amountPaise,
    },
  });
}
