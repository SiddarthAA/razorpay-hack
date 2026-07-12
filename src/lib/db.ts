import "server-only";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { jsonToSuggestedAction, rowToEvent, rowToProfile, rowToSettings } from "@/lib/mappers";
import type { Connection, EventInfo, EventStats, Match, Profile, Settings, Transaction } from "@/lib/types";

/* eslint-disable @typescript-eslint/no-explicit-any */

const PROFILE_COLS: Record<string, string> = {
  fullName: "full_name", headline: "headline", bio: "bio", company: "company", role: "role",
  location: "location", persona: "persona", linkedinUrl: "linkedin_url", twitterUrl: "twitter_url",
  offers: "offers", wants: "wants", interests: "interests", intent: "intent", onboarded: "onboarded",
};

function profilePatchToRow(patch: Record<string, unknown>) {
  const row: Record<string, unknown> = {};
  for (const [k, col] of Object.entries(PROFILE_COLS)) if (k in patch) row[col] = patch[k];
  return row;
}

// ---------------- event + stats ----------------
export async function getEvent(eventId: string): Promise<EventInfo | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const { data } = await admin.from("events").select("*").eq("id", eventId).maybeSingle();
  return data ? rowToEvent(data) : null;
}

export async function getStats(eventId: string, userId: string): Promise<EventStats> {
  const admin = createAdminClient();
  if (!admin) return { attendees: 0, online: 0, connectionsMade: 0, dealsClosed: 0, gmvPaise: 0 };
  const [att, on, conn, txns] = await Promise.all([
    admin.from("event_members").select("*", { count: "exact", head: true }).eq("event_id", eventId),
    admin.from("event_members").select("*", { count: "exact", head: true }).eq("event_id", eventId).eq("online", true),
    admin.from("connections").select("*", { count: "exact", head: true }).eq("event_id", eventId).eq("profile_id", userId),
    admin.from("transactions").select("amount_paise,status").eq("event_id", eventId).or(`from_profile.eq.${userId},to_profile.eq.${userId}`),
  ]);
  const captured = (txns.data ?? []).filter((t: any) => t.status === "captured");
  return {
    attendees: att.count ?? 0,
    online: on.count ?? 0,
    connectionsMade: conn.count ?? 0,
    dealsClosed: captured.length,
    gmvPaise: captured.reduce((s: number, t: any) => s + Number(t.amount_paise), 0),
  };
}

// ---------------- attendees (the room) ----------------
export async function getAttendees(eventId: string, selfId: string, q?: string): Promise<Profile[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase.from("event_members").select("online, profile:profiles(*)").eq("event_id", eventId);
  let list = (data ?? [])
    .map((m: any) => (m.profile ? rowToProfile(m.profile, m.online) : null))
    .filter((p: Profile | null): p is Profile => Boolean(p) && p!.id !== selfId && p!.onboarded);
  if (q) {
    const s = q.toLowerCase();
    list = list.filter((p) =>
      [p.fullName, p.headline, p.company, ...p.offers, ...p.wants, ...p.interests]
        .filter(Boolean)
        .some((f) => String(f).toLowerCase().includes(s)),
    );
  }
  return list;
}

// ---------------- profile + settings ----------------
export async function updateMyProfile(userId: string, patch: Record<string, unknown>): Promise<Profile | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase.from("profiles").update(profilePatchToRow(patch)).eq("id", userId).select().maybeSingle();
  return data ? rowToProfile(data) : null;
}

export async function updateMySettings(userId: string, patch: Partial<Settings>): Promise<Settings | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const row: Record<string, unknown> = {};
  if (patch.autoApprove !== undefined) row.auto_approve = patch.autoApprove;
  if (patch.autoApproveLimitPaise !== undefined) row.auto_approve_limit_paise = patch.autoApproveLimitPaise;
  if (patch.spendLimitPaise !== undefined) row.spend_limit_paise = patch.spendLimitPaise;
  if (patch.discoverable !== undefined) row.discoverable = patch.discoverable;
  const { data } = await supabase.from("settings").upsert({ profile_id: userId, ...row }).eq("profile_id", userId).select().maybeSingle();
  return data ? rowToSettings(data) : null;
}

// ---------------- matches ----------------
export async function getMatches(eventId: string, userId: string): Promise<Match[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("matches")
    .select("*, other:profiles!matches_b_profile_fkey(*)")
    .eq("a_profile", userId)
    .eq("event_id", eventId)
    .order("score", { ascending: false });
  return (data ?? [])
    .filter((m: any) => m.other)
    .map((m: any) => ({
      id: m.id,
      otherProfileId: m.b_profile,
      otherProfile: rowToProfile(m.other),
      score: m.score,
      rationale: m.rationale ?? "",
      suggestedAction: jsonToSuggestedAction(m.suggested_action),
      status: m.status,
      createdAt: m.created_at,
    }));
}

export async function setMatchStatus(userId: string, id: string, status: "approved" | "declined"): Promise<boolean> {
  const supabase = await createClient();
  if (!supabase) return false;
  const { data } = await supabase.from("matches").update({ status }).eq("id", id).eq("a_profile", userId).select("event_id, b_profile").maybeSingle();
  if (!data) return false;
  if (status === "approved") {
    await supabase.from("connections").upsert(
      { event_id: data.event_id, profile_id: userId, other_profile_id: data.b_profile },
      { onConflict: "event_id,profile_id,other_profile_id" },
    );
  }
  return true;
}

// ---------------- connections ----------------
export async function getConnections(userId: string): Promise<Connection[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("connections")
    .select("*, other:profiles!connections_other_profile_id_fkey(*)")
    .eq("profile_id", userId)
    .order("created_at", { ascending: false });
  return (data ?? [])
    .filter((c: any) => c.other)
    .map((c: any) => ({ id: c.id, otherProfile: rowToProfile(c.other), connectedAt: c.created_at, note: c.note ?? undefined }));
}

// ---------------- transactions ----------------
export async function getTransactions(userId: string): Promise<Transaction[]> {
  const supabase = await createClient();
  if (!supabase) return [];
  const { data } = await supabase
    .from("transactions")
    .select("*, from_p:profiles!transactions_from_profile_fkey(*), to_p:profiles!transactions_to_profile_fkey(*)")
    .or(`from_profile.eq.${userId},to_profile.eq.${userId}`)
    .order("created_at", { ascending: false });
  return (data ?? []).map((t: any) => {
    const outgoing = t.from_profile === userId;
    const counterRow = outgoing ? t.to_p : t.from_p;
    return {
      id: t.id,
      direction: outgoing ? "outgoing" : "incoming",
      counterparty: counterRow ? rowToProfile(counterRow) : rowToProfile({ id: "?", full_name: "Someone" }),
      amountPaise: Number(t.amount_paise),
      description: t.description ?? "",
      status: t.status,
      paymentUrl: t.razorpay_ref ?? undefined,
      createdAt: t.created_at,
    };
  });
}

export async function createDeal(
  userId: string,
  eventId: string,
  toProfileId: string,
  amountPaise: number,
  description: string,
  paymentUrl?: string,
): Promise<Transaction | null> {
  const supabase = await createClient();
  if (!supabase) return null;
  const { data } = await supabase
    .from("transactions")
    .insert({ event_id: eventId, from_profile: userId, to_profile: toProfileId, amount_paise: amountPaise, description, razorpay_ref: paymentUrl, status: "pending" })
    .select("*, to_p:profiles!transactions_to_profile_fkey(*)")
    .maybeSingle();
  if (!data) return null;
  return {
    id: data.id,
    direction: "outgoing",
    counterparty: data.to_p ? rowToProfile(data.to_p) : rowToProfile({ id: toProfileId, full_name: "Attendee" }),
    amountPaise: Number(data.amount_paise),
    description: data.description ?? "",
    status: data.status,
    paymentUrl: data.razorpay_ref ?? undefined,
    createdAt: data.created_at,
  };
}

export async function getProfileById(id: string): Promise<Profile | null> {
  const admin = createAdminClient();
  if (!admin) return null;
  const { data } = await admin.from("profiles").select("*").eq("id", id).maybeSingle();
  return data ? rowToProfile(data) : null;
}
