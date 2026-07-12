import { NextResponse } from "next/server";
import { getSessionContext } from "@/lib/session";
import { getConnections } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  const ctx = await getSessionContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  return NextResponse.json({ connections: await getConnections(ctx.userId) });
}
