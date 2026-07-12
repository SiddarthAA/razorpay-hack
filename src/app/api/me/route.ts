import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/session";
import { updateMyProfile } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getSessionContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ profile: ctx.profile, settings: ctx.settings });
}

const ALLOWED = [
  "fullName", "headline", "bio", "company", "role", "location", "persona",
  "linkedinUrl", "twitterUrl", "offers", "wants", "interests", "intent",
];

export async function PUT(req: Request) {
  const ctx = await getSessionContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const patch: Record<string, unknown> = {};
  for (const k of ALLOWED) if (k in body) patch[k] = body[k];
  const profile = await updateMyProfile(ctx.userId, patch);
  return NextResponse.json({ profile });
}
