import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/session";
import { getEvent, getStats } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getSessionContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ctx.eventId) {
    return NextResponse.json({ event: null, stats: { attendees: 0, online: 0, connectionsMade: 0, dealsClosed: 0, gmvPaise: 0 } });
  }
  const [event, stats] = await Promise.all([getEvent(ctx.eventId), getStats(ctx.eventId, ctx.userId)]);
  return NextResponse.json({ event, stats });
}
