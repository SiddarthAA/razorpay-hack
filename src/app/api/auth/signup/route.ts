import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { usernameToEmail } from "@/lib/username";

export const dynamic = "force-dynamic";

// Server-side signup: creates a confirmed Supabase user (via the admin API) so
// username+password works instantly with no email-confirmation step. The
// handle_new_user trigger then creates the profile + settings rows.
export async function POST(req: Request) {
  const { username, password } = await req.json().catch(() => ({}));
  if (!username?.trim()) return NextResponse.json({ error: "Username required" }, { status: 400 });
  if (!password || password.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters" }, { status: 400 });
  }

  const admin = createAdminClient();
  if (!admin) return NextResponse.json({ error: "Auth is not configured" }, { status: 500 });

  const email = usernameToEmail(username);
  const { error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { username: username.trim(), full_name: username.trim() },
  });

  if (error) {
    const dup = /registered|already|exists/i.test(error.message);
    return NextResponse.json(
      { error: dup ? "That username is taken — try signing in" : error.message },
      { status: dup ? 409 : 400 },
    );
  }
  return NextResponse.json({ ok: true, email });
}
