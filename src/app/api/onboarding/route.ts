import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/session";
import { updateMyProfile } from "@/lib/db";

export const dynamic = "force-dynamic";

const ALLOWED = [
  "fullName", "headline", "bio", "intent", "persona",
  "offers", "wants", "interests", "linkedinUrl", "twitterUrl",
];

// Completes onboarding: writes the profile the wizard built + marks onboarded.
export async function POST(req: Request) {
  const ctx = await getSessionContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const patch: Record<string, unknown> = { onboarded: true };
  for (const k of ALLOWED) if (k in body) patch[k] = body[k];
  const profile = await updateMyProfile(ctx.userId, patch);
  return NextResponse.json({ profile });
}
