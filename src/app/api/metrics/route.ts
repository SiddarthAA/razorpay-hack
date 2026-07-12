import { NextResponse } from "next/server";
import { computeMetrics } from "@/lib/data";
import { isRazorpayConfigured } from "@/lib/razorpay";
import { hermesStatus } from "@/lib/hermes";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    metrics: computeMetrics(),
    mode: {
      razorpay: isRazorpayConfigured() ? "live" : "simulate",
      hermes: hermesStatus(),
    },
  });
}
