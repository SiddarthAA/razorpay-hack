import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

// Join an event by code via the join_event RPC (SECURITY DEFINER).
export async function POST(req: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: "Auth not configured" }, { status: 500 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { code } = await req.json().catch(() => ({}));
  if (!code || !String(code).trim()) return NextResponse.json({ error: "Event code required" }, { status: 400 });

  const { data, error } = await supabase.rpc("join_event", { p_code: String(code).trim() });
  if (error) return NextResponse.json({ error: error.message || "Invalid event code" }, { status: 400 });
  return NextResponse.json({ event: data });
}
