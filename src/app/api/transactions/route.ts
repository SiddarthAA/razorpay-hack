import { NextResponse } from "next/server";
import { getTransactions } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const limit = Math.min(Number(searchParams.get("limit")) || 25, 200);
  return NextResponse.json({ transactions: getTransactions().slice(0, limit) });
}
