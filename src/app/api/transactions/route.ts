import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/session";
import { createDeal, getProfileById, getTransactions } from "@/lib/db";
import { createPaymentLink } from "@/lib/razorpay";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getSessionContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ transactions: await getTransactions(ctx.userId) });
}

// Create a deal with another attendee: Razorpay payment link + a pending txn.
export async function POST(req: Request) {
  const ctx = await getSessionContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ctx.eventId) return NextResponse.json({ error: "Join an event first" }, { status: 400 });

  const { toProfileId, amountPaise, description } = await req.json().catch(() => ({}));
  const counterparty = toProfileId ? await getProfileById(toProfileId) : null;
  if (!counterparty) return NextResponse.json({ error: "Unknown counterparty" }, { status: 400 });
  if (!amountPaise || amountPaise < 100) return NextResponse.json({ error: "Invalid amount (min ₹1)" }, { status: 400 });

  const desc = description || `Deal with ${counterparty.fullName}`;
  const link = await createPaymentLink(amountPaise, desc, { name: counterparty.fullName });
  const transaction = await createDeal(ctx.userId, ctx.eventId, toProfileId, amountPaise, desc, link.url);
  return NextResponse.json({ transaction });
}
