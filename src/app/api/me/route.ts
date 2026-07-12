import { NextResponse } from "next/server";
import { getCurrentProfile, getSettings, updateProfile } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ profile: getCurrentProfile(), settings: getSettings() });
}

export async function PUT(req: Request) {
  const patch = await req.json().catch(() => ({}));
  const allowed = [
    "fullName", "headline", "bio", "company", "role", "location", "persona",
    "githubUrl", "linkedinUrl", "twitterUrl", "offers", "wants", "interests", "intent", "online",
  ];
  const clean: Record<string, unknown> = {};
  for (const k of allowed) if (k in patch) clean[k] = patch[k];
  return NextResponse.json({ profile: updateProfile(clean) });
}
