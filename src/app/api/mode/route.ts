import { NextResponse } from "next/server";
import { isRazorpayConfigured } from "@/lib/razorpay";
import { hermesStatus } from "@/lib/hermes";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    razorpay: isRazorpayConfigured() ? "live" : "simulate",
    hermes: hermesStatus(),
  });
}
