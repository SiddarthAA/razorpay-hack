// Core domain types for Razor — an AI-agent matchmaker for tech events.

export type Persona =
  | "founder"
  | "freelancer"
  | "investor"
  | "engineer"
  | "designer"
  | "student"
  | "other";

export interface Profile {
  id: string;
  fullName: string;
  headline: string;
  bio: string;
  avatarUrl?: string;
  company?: string;
  role?: string;
  location?: string;
  persona: Persona;
  githubUrl?: string;
  linkedinUrl?: string;
  twitterUrl?: string;
  /** What this person can provide. */
  offers: string[];
  /** What this person is looking for. */
  wants: string[];
  interests: string[];
  /** Why they're at the event. */
  intent: string;
  onboarded: boolean;
  online: boolean;
  createdAt: string;
}

export interface Settings {
  autoApprove: boolean;
  autoApproveLimitPaise: number;
  spendLimitPaise: number;
  discoverable: boolean;
}

export type SuggestedActionType = "intro" | "service" | "transaction";

export interface SuggestedAction {
  type: SuggestedActionType;
  /** Human-facing label, e.g. "Buy n8n automation setup". */
  label: string;
  amountPaise?: number;
  description?: string;
}

export type MatchStatus = "pending" | "approved" | "declined";

export interface Match {
  id: string;
  otherProfileId: string;
  /** Embedded for convenient rendering. */
  otherProfile: Profile;
  /** 0–100. */
  score: number;
  rationale: string;
  suggestedAction: SuggestedAction;
  status: MatchStatus;
  createdAt: string;
}

export interface Connection {
  id: string;
  otherProfile: Profile;
  connectedAt: string;
  note?: string;
}

export type TransactionStatus = "pending" | "captured" | "refunded" | "failed";

export interface Transaction {
  id: string;
  direction: "outgoing" | "incoming";
  counterparty: Profile;
  amountPaise: number;
  description: string;
  status: TransactionStatus;
  paymentUrl?: string;
  createdAt: string;
}

export interface EventInfo {
  id: string;
  name: string;
  venue: string;
  startsAt: string;
  endsAt: string;
}

export interface EventStats {
  attendees: number;
  online: number;
  connectionsMade: number;
  dealsClosed: number;
  gmvPaise: number;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

// ---- Hermes ingest/match contract ----

export interface MatchResult {
  otherProfileId: string;
  score: number;
  rationale: string;
  suggestedAction: SuggestedAction;
}
