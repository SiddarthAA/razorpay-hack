import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/session";
import { getAttendees } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const ctx = await getSessionContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ctx.eventId) return NextResponse.json({ attendees: [] });
  const q = new URL(req.url).searchParams.get("q") ?? undefined;
  const attendees = await getAttendees(ctx.eventId, ctx.userId, q || undefined);
  return NextResponse.json({ attendees });
}
