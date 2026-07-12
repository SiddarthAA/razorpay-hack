import { NextResponse } from "next/server";
import { isRazorpayConfigured } from "@/lib/razorpay";
import { isSupabaseConfigured } from "@/lib/supabase";
import { hermesStatus } from "@/lib/hermes";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    supabase: isSupabaseConfigured() ? "live" : "demo",
    razorpay: isRazorpayConfigured() ? "live" : "simulate",
    hermes: hermesStatus(),
  });
}
