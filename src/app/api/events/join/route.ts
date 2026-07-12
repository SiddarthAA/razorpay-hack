import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getEvent } from "@/lib/data";

export const dynamic = "force-dynamic";

// Join an event by code. Real mode -> join_event RPC; demo mode -> the seed event.
export async function POST(req: Request) {
  const { code } = await req.json().catch(() => ({}));
  const supabase = await createClient();

  if (!supabase) {
    // demo mode: accept any code, return the seeded event
    return NextResponse.json({ event: getEvent(), demo: true });
  }

  if (!code || !String(code).trim()) {
    return NextResponse.json({ error: "Event code required" }, { status: 400 });
  }
  const { data, error } = await supabase.rpc("join_event", { p_code: String(code).trim() });
  if (error) return NextResponse.json({ error: error.message || "Invalid event code" }, { status: 400 });
  return NextResponse.json({ event: data });
}
