import "server-only";
import { createClient } from "@/lib/supabase/server";
import { rowToProfile, rowToSettings } from "@/lib/mappers";
import type { Profile, Settings } from "@/lib/types";

export interface SessionContext {
  userId: string;
  email: string | null;
  profile: Profile | null;
  settings: Settings | null;
  /** The user's active event (most recently joined), or null if not in one. */
  eventId: string | null;
}

/** Resolve the authenticated user + their profile/settings/active event. */
export async function getSessionContext(): Promise<SessionContext | null> {
  const supabase = await createClient();
  if (!supabase) return null;

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const [{ data: profileRow }, { data: settingsRow }, { data: membership }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", user.id).maybeSingle(),
    supabase.from("settings").select("*").eq("profile_id", user.id).maybeSingle(),
    supabase
      .from("event_members")
      .select("event_id")
      .eq("profile_id", user.id)
      .order("joined_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  return {
    userId: user.id,
    email: user.email ?? null,
    profile: profileRow ? rowToProfile(profileRow) : null,
    settings: settingsRow ? rowToSettings(settingsRow) : null,
    eventId: membership?.event_id ?? null,
  };
}
