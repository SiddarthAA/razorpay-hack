// snake_case Supabase rows -> camelCase domain types.

import type { EventInfo, Profile, Settings, SuggestedAction } from "./types";

/* eslint-disable @typescript-eslint/no-explicit-any */

export function rowToProfile(r: any, online = false): Profile {
  return {
    id: r.id,
    fullName: r.full_name ?? "New attendee",
    headline: r.headline ?? "",
    bio: r.bio ?? "",
    avatarUrl: r.avatar_url ?? undefined,
    company: r.company ?? undefined,
    role: r.role ?? undefined,
    location: r.location ?? undefined,
    persona: r.persona ?? "other",
    linkedinUrl: r.linkedin_url ?? undefined,
    twitterUrl: r.twitter_url ?? undefined,
    offers: r.offers ?? [],
    wants: r.wants ?? [],
    interests: r.interests ?? [],
    intent: r.intent ?? "",
    onboarded: !!r.onboarded,
    online: !!(r.online ?? online),
    createdAt: r.created_at ?? new Date().toISOString(),
  };
}

export function rowToSettings(r: any): Settings {
  return {
    autoApprove: !!r?.auto_approve,
    autoApproveLimitPaise: Number(r?.auto_approve_limit_paise ?? 200000),
    spendLimitPaise: Number(r?.spend_limit_paise ?? 1000000),
    discoverable: r?.discoverable ?? true,
  };
}

export function rowToEvent(r: any): EventInfo {
  return {
    id: r.id,
    name: r.name,
    venue: r.venue ?? "",
    startsAt: r.starts_at ?? "",
    endsAt: r.ends_at ?? "",
  };
}

export function jsonToSuggestedAction(j: any): SuggestedAction {
  return {
    type: j?.type ?? "intro",
    label: j?.label ?? "Connect",
    amountPaise: j?.amount_paise ?? j?.amountPaise ?? undefined,
    description: j?.description ?? undefined,
  };
}
