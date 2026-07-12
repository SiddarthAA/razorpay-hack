import { NextResponse } from "next/server";
import { getEvent, getStats } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ event: getEvent(), stats: getStats() });
}
