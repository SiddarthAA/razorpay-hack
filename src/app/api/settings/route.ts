import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/session";
import { updateMySettings } from "@/lib/db";
import type { Settings } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getSessionContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ settings: ctx.settings });
}

export async function PUT(req: Request) {
  const ctx = await getSessionContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const body = await req.json().catch(() => ({}));
  const patch: Partial<Settings> = {};
  for (const k of ["autoApprove", "autoApproveLimitPaise", "spendLimitPaise", "discoverable"] as const) {
    if (k in body) (patch as Record<string, unknown>)[k] = body[k];
  }
  const settings = await updateMySettings(ctx.userId, patch);
  return NextResponse.json({ settings });
}
