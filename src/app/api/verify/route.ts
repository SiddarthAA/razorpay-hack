import { NextResponse } from "next/server";
import { verifySignature } from "@/lib/razorpay";
import { addTransaction, PRODUCTS } from "@/lib/data";
import type { PaymentMethod, Transaction } from "@/lib/types";

const METHODS: PaymentMethod[] = ["upi", "card", "netbanking", "wallet"];

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const {
      simulated,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      productId,
      amount,
      customer,
      email,
      method,
    } = body;

    let paymentId = razorpay_payment_id as string | undefined;

    if (!simulated) {
      if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
        return NextResponse.json({ error: "Missing payment fields" }, { status: 400 });
      }
      const ok = verifySignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
      if (!ok) return NextResponse.json({ ok: false, error: "Signature verification failed" }, { status: 400 });
    } else {
      paymentId = `pay_SIM${Date.now().toString(36).toUpperCase()}`;
    }

    const product = productId ? PRODUCTS.find((p) => p.id === productId) : undefined;
    const finalAmount = Number(product?.price ?? amount) || 0;

    const txn: Transaction = {
      id: paymentId ?? `pay_${Date.now().toString(36).toUpperCase()}`,
      amount: finalAmount,
      currency: "INR",
      status: "captured",
      method: METHODS.includes(method) ? method : "upi",
      customer: customer || "Guest Customer",
      email: email || "guest@example.com",
      description: product ? product.name : "Custom payment",
      createdAt: new Date().toISOString(),
      simulated: Boolean(simulated),
    };
    addTransaction(txn);

    return NextResponse.json({ ok: true, transaction: txn });
  } catch (err) {
    console.error("verify error", err);
    return NextResponse.json({ error: "Verification error" }, { status: 500 });
  }
}
