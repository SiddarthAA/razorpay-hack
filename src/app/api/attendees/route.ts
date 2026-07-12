import { NextResponse } from "next/server";
import { getAttendees } from "@/lib/data";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").toLowerCase().trim();
  let attendees = getAttendees();
  if (q) {
    attendees = attendees.filter((a) =>
      [a.fullName, a.headline, a.company, ...a.offers, ...a.wants, ...a.interests]
        .filter(Boolean)
        .some((f) => f!.toLowerCase().includes(q)),
    );
  }
  return NextResponse.json({ attendees });
}
