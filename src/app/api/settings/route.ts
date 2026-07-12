import { NextResponse } from "next/server";
import { getSettings, updateSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ settings: getSettings() });
}

export async function PUT(req: Request) {
  const patch = await req.json().catch(() => ({}));
  const allowed = ["autoApprove", "autoApproveLimitPaise", "spendLimitPaise", "discoverable"];
  const clean: Record<string, unknown> = {};
  for (const k of allowed) if (k in patch) clean[k] = patch[k];
  return NextResponse.json({ settings: updateSettings(clean) });
}
