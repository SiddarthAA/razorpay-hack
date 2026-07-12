// Server-side Razorpay client + helpers. When keys are absent the app runs in
// "simulate mode" so the full checkout loop is testable with zero secrets.

import crypto from "crypto";
import Razorpay from "razorpay";

const KEY_ID = process.env.RAZORPAY_KEY_ID;
const KEY_SECRET = process.env.RAZORPAY_KEY_SECRET;

export function isRazorpayConfigured(): boolean {
  return Boolean(KEY_ID && KEY_SECRET);
}

let _client: Razorpay | null = null;
function client(): Razorpay {
  if (!_client) _client = new Razorpay({ key_id: KEY_ID!, key_secret: KEY_SECRET! });
  return _client;
}

export interface CreatedOrder {
  orderId: string;
  amount: number;
  currency: string;
  keyId: string | null;
  simulated: boolean;
}

export async function createOrder(
  amount: number,
  currency = "INR",
  receipt?: string,
): Promise<CreatedOrder> {
  if (!isRazorpayConfigured()) {
    return {
      orderId: `order_SIM${Date.now().toString(36).toUpperCase()}`,
      amount,
      currency,
      keyId: null,
      simulated: true,
    };
  }
  const order = await client().orders.create({
    amount,
    currency,
    receipt: receipt ?? `rcpt_${Date.now()}`,
  });
  return {
    orderId: order.id,
    amount: Number(order.amount),
    currency: order.currency,
    keyId: KEY_ID!,
    simulated: false,
  };
}

export function verifySignature(orderId: string, paymentId: string, signature: string): boolean {
  if (!KEY_SECRET) return false;
  const expected = crypto
    .createHmac("sha256", KEY_SECRET)
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(signature));
  } catch {
    return false;
  }
}

export interface CreatedPaymentLink {
  url: string;
  id: string;
  simulated: boolean;
}

export async function createPaymentLink(
  amount: number,
  description: string,
  customer?: { name?: string; email?: string },
): Promise<CreatedPaymentLink> {
  if (!isRazorpayConfigured()) {
    const id = `plink_SIM${Date.now().toString(36).toUpperCase()}`;
    return { id, url: `https://rzp.io/i/${id}`, simulated: true };
  }
  // razorpay SDK exposes paymentLink.create
  const link = await (client() as unknown as {
    paymentLink: { create: (o: Record<string, unknown>) => Promise<{ id: string; short_url: string }> };
  }).paymentLink.create({
    amount,
    currency: "INR",
    description,
    customer: customer ? { name: customer.name, email: customer.email } : undefined,
    notify: { sms: false, email: Boolean(customer?.email) },
    reminder_enable: true,
  });
  return { id: link.id, url: link.short_url, simulated: false };
}
