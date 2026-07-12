// Core domain types shared across the app (frontend + BFF).

export type PaymentMethod = "upi" | "card" | "netbanking" | "wallet";

export type PaymentStatus = "captured" | "failed" | "refunded";

export interface Transaction {
  id: string;
  /** Amount in the smallest currency unit (paise for INR). */
  amount: number;
  currency: string;
  status: PaymentStatus;
  method: PaymentMethod;
  customer: string;
  email: string;
  description: string;
  /** ISO 8601 timestamp. */
  createdAt: string;
  /** True when produced by simulate-mode (no real Razorpay keys). */
  simulated?: boolean;
}

export interface RevenuePoint {
  date: string; // YYYY-MM-DD
  revenue: number; // paise
  count: number;
}

export interface Breakdown {
  key: string;
  label: string;
  count: number;
  revenue: number; // paise
}

export interface Metrics {
  totalRevenue: number; // paise
  totalTransactions: number;
  successRate: number; // 0..1
  avgOrderValue: number; // paise
  refundedAmount: number; // paise
  revenueSeries: RevenuePoint[];
  methodBreakdown: Breakdown[];
  statusBreakdown: Breakdown[];
  /** Percentage change vs the prior period, for headline KPIs. */
  deltas: {
    revenue: number;
    transactions: number;
    successRate: number;
    avgOrderValue: number;
  };
}

export interface Product {
  id: string;
  name: string;
  description: string;
  /** Price in paise. */
  price: number;
  emoji: string;
}

// ---- Agent (Hermes) contract types ----

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

/** An action the agent brain proposes; the Next BFF executes safe ones. */
export interface AgentAction {
  type: "create_payment_link" | "none";
  amount?: number; // paise
  currency?: string;
  description?: string;
  customer?: string;
}

export interface AgentResult {
  reply: string;
  actions?: AgentAction[];
  /** Results of actions the BFF executed (e.g. a created payment link URL). */
  executed?: { type: string; summary: string; url?: string }[];
  /** Which brain answered: real Hermes, local Anthropic fallback, or heuristic. */
  source: "hermes" | "anthropic" | "mock";
}
