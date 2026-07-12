import type { Profile } from "@/lib/types";

// Data collected across the onboarding wizard. `wants`/`offers` are kept as raw
// comma-separated strings while editing and split into arrays on submit.
export interface WizardData {
  eventCode: string;
  linkedinHandle: string;
  twitterHandle: string;
  fullName: string;
  headline: string;
  intent: string;
  wants: string;
  offers: string;
}

export const emptyWizardData: WizardData = {
  eventCode: "",
  linkedinHandle: "",
  twitterHandle: "",
  fullName: "",
  headline: "",
  intent: "",
  wants: "",
  offers: "",
};

export function splitList(value: string): string[] {
  return value
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

// Strip a leading "@" (and surrounding whitespace) from a social handle.
function cleanHandle(handle: string): string {
  return handle.trim().replace(/^@+/, "");
}

// Build a Profile from the wizard state for the live preview / submit payload.
export function buildProfile(data: WizardData): Profile {
  const linkedin = cleanHandle(data.linkedinHandle);
  const twitter = cleanHandle(data.twitterHandle);
  return {
    id: "preview",
    fullName: data.fullName.trim() || "Your name",
    headline: data.headline.trim() || "One line about you",
    bio: data.intent.trim(),
    persona: "other",
    linkedinUrl: linkedin ? `https://linkedin.com/in/${linkedin}` : undefined,
    twitterUrl: twitter ? `https://x.com/${twitter}` : undefined,
    offers: splitList(data.offers),
    wants: splitList(data.wants),
    interests: [],
    intent: data.intent.trim(),
    onboarded: false,
    online: true,
    createdAt: new Date().toISOString(),
  };
}
