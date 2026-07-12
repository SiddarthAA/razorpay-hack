import { NextResponse } from "next/server";
import { getMatches, setMatchStatus } from "@/lib/data";
import type { MatchStatus } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ matches: getMatches() });
}

// Approve or decline a match. Approving creates a connection.
export async function POST(req: Request) {
  const { id, action } = await req.json().catch(() => ({}));
  if (!id || !["approve", "decline"].includes(action)) {
    return NextResponse.json({ error: "id and action (approve|decline) required" }, { status: 400 });
  }
  const status: MatchStatus = action === "approve" ? "approved" : "declined";
  const match = setMatchStatus(id, status);
  if (!match) return NextResponse.json({ error: "Match not found" }, { status: 404 });
  return NextResponse.json({ match });
}
