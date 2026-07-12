import { NextResponse } from "next/server";
import { createOrder } from "@/lib/razorpay";
import { PRODUCTS } from "@/lib/data";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    let amount = Number(body.amount);
    if (body.productId) {
      const product = PRODUCTS.find((p) => p.id === body.productId);
      if (!product) return NextResponse.json({ error: "Unknown product" }, { status: 400 });
      amount = product.price;
    }
    if (!amount || amount < 100) {
      return NextResponse.json({ error: "Invalid amount (min ₹1)" }, { status: 400 });
    }
    const order = await createOrder(amount, "INR", body.receipt);
    return NextResponse.json(order);
  } catch (err) {
    console.error("orders error", err);
    return NextResponse.json({ error: "Failed to create order" }, { status: 500 });
  }
}
