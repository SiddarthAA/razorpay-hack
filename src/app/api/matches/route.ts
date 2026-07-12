import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/session";
import { getMatches, setMatchStatus } from "@/lib/db";
import { getMatches as computeMatches, hermesStatus } from "@/lib/hermes";

export const dynamic = "force-dynamic";
export const maxDuration = 60; // allow the Hermes engine (+ cold start) to compute

export async function GET() {
  const ctx = await getSessionContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!ctx.eventId) return NextResponse.json({ matches: [] });

  let matches = await getMatches(ctx.eventId, ctx.userId);

  // No matches yet? Ask the Hermes engine to compute them (it stores to Supabase),
  // then re-read. First call may be slow (engine cold start).
  if (matches.length === 0 && hermesStatus() === "hermes") {
    try {
      await computeMatches(ctx.eventId, ctx.userId);
      matches = await getMatches(ctx.eventId, ctx.userId);
    } catch {
      /* engine unavailable — return empty, the client can retry */
    }
  }
  return NextResponse.json({ matches });
}

export async function POST(req: Request) {
  const ctx = await getSessionContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id, action } = await req.json().catch(() => ({}));

  if (action === "refresh") {
    if (ctx.eventId && hermesStatus() === "hermes") {
      try {
        await computeMatches(ctx.eventId, ctx.userId);
      } catch {
        /* ignore */
      }
    }
    return NextResponse.json({ matches: ctx.eventId ? await getMatches(ctx.eventId, ctx.userId) : [] });
  }

  if (!id || !["approve", "decline"].includes(action)) {
    return NextResponse.json({ error: "id and action (approve|decline|refresh) required" }, { status: 400 });
  }
  const ok = await setMatchStatus(ctx.userId, id, action === "approve" ? "approved" : "declined");
  if (!ok) return NextResponse.json({ error: "Match not found" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
