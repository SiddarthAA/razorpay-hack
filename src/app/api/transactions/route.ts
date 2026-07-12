import { NextResponse } from "next/server";
import { addTransaction, getProfile, getTransactions } from "@/lib/data";
import { createPaymentLink } from "@/lib/razorpay";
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

  const link = await createPaymentLink(amountPaise, description || `Deal with ${counterparty.fullName}`, {
    name: counterparty.fullName,
  });

  const txn: Transaction = {
    id: `txn_${Date.now().toString(36).toUpperCase()}`,
    direction: "outgoing",
    counterparty,
    amountPaise,
    description: description || `Deal with ${counterparty.fullName}`,
    status: "pending",
    paymentUrl: link.url,
    createdAt: new Date().toISOString(),
  };
  addTransaction(txn);
  return NextResponse.json({ transaction: txn });
}
