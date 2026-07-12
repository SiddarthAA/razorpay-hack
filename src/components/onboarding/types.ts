import type { Profile } from "@/lib/types";

// Data collected across the onboarding wizard. `wants`/`offers` are kept as raw
// comma-separated strings while editing and split into arrays on submit.
export interface WizardData {
  eventCode: string;
  githubHandle: string;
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
  githubHandle: "",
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

// Build a Profile from the wizard state for the live preview / submit payload.
export function buildProfile(data: WizardData): Profile {
  return {
    id: "preview",
    fullName: data.fullName.trim() || "Your name",
    headline: data.headline.trim() || "One line about you",
    bio: data.intent.trim(),
    persona: "other",
    githubUrl: data.githubHandle ? `https://github.com/${data.githubHandle}` : undefined,
    linkedinUrl: data.linkedinHandle ? `https://linkedin.com/in/${data.linkedinHandle}` : undefined,
    twitterUrl: data.twitterHandle ? `https://x.com/${data.twitterHandle}` : undefined,
    offers: splitList(data.offers),
    wants: splitList(data.wants),
    interests: [],
    intent: data.intent.trim(),
    onboarded: false,
    online: true,
    createdAt: new Date().toISOString(),
  };
}
