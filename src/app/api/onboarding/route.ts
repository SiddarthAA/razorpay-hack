import { NextResponse } from "next/server";
import { updateProfile } from "@/lib/data";

export const dynamic = "force-dynamic";

// Completes onboarding: saves the profile built during the wizard/chat.
export async function POST(req: Request) {
  const body = await req.json().catch(() => ({}));
  const allowed = [
    "fullName", "headline", "bio", "company", "role", "location", "persona",
    "githubUrl", "linkedinUrl", "twitterUrl", "offers", "wants", "interests", "intent",
  ];
  const clean: Record<string, unknown> = { onboarded: true };
  for (const k of allowed) if (k in body) clean[k] = body[k];
  return NextResponse.json({ profile: updateProfile(clean) });
}
