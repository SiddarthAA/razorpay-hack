// In-memory data layer: deterministic seed of realistic transactions plus a
// live store that real (or simulated) payments append to. This is the source of
// truth for the dashboard. On serverless the seed always renders; live appends
// persist within a warm instance (swap for Vercel KV / Upstash to make durable).

import type {
  Breakdown,
  Metrics,
  PaymentMethod,
  PaymentStatus,
  Product,
  RevenuePoint,
  Transaction,
} from "./types";

export const PRODUCTS: Product[] = [
  { id: "prod_pro", name: "Razor Pro", description: "Advanced analytics + priority support", price: 149900, emoji: "⚡" },
  { id: "prod_team", name: "Team Plan", description: "Up to 10 seats, shared dashboards", price: 499900, emoji: "👥" },
  { id: "prod_starter", name: "Starter", description: "Everything you need to begin", price: 49900, emoji: "🚀" },
  { id: "prod_addon", name: "Extra Credits", description: "10,000 API credits top-up", price: 29900, emoji: "🎟️" },
];

// -- deterministic PRNG so demo data is stable per deploy --
function mulberry32(seed: number) {
  return function () {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick<T>(rng: () => number, weighted: [T, number][]): T {
  const total = weighted.reduce((s, [, w]) => s + w, 0);
  let r = rng() * total;
  for (const [val, w] of weighted) {
    if ((r -= w) <= 0) return val;
  }
  return weighted[0][0];
}

const FIRST = ["Aarav", "Diya", "Vivaan", "Ananya", "Reyansh", "Isha", "Kabir", "Myra", "Arjun", "Sara", "Ishaan", "Anika", "Vihaan", "Riya", "Aditya", "Zara"];
const LAST = ["Sharma", "Patel", "Reddy", "Nair", "Iyer", "Gupta", "Menon", "Das", "Rao", "Khan", "Bose", "Mehta"];

const METHOD_WEIGHTS: [PaymentMethod, number][] = [
  ["upi", 56], ["card", 24], ["netbanking", 12], ["wallet", 8],
];
const STATUS_WEIGHTS: [PaymentStatus, number][] = [
  ["captured", 92], ["failed", 6], ["refunded", 2],
];
const AMOUNTS = [49900, 29900, 149900, 499900, 99900, 19900, 79900, 249900];

function generateSeed(): Transaction[] {
  const rng = mulberry32(20260712);
  const txns: Transaction[] = [];
  const now = Date.now();
  const DAYS = 30;
  let counter = 1000;

  for (let d = DAYS - 1; d >= 0; d--) {
    // gentle upward trend + weekend dip for realism
    const dow = new Date(now - d * 86400000).getDay();
    const weekend = dow === 0 || dow === 6 ? 0.6 : 1;
    const trend = 0.7 + (DAYS - d) / DAYS; // ramps 0.7 -> 1.7
    const perDay = Math.max(1, Math.round((4 + rng() * 6) * weekend * trend));
    for (let i = 0; i < perDay; i++) {
      const dayStart = now - d * 86400000;
      const ts = dayStart - Math.floor(rng() * 86400000);
      const status = pick(rng, STATUS_WEIGHTS);
      const first = FIRST[Math.floor(rng() * FIRST.length)];
      const last = LAST[Math.floor(rng() * LAST.length)];
      const amount = AMOUNTS[Math.floor(rng() * AMOUNTS.length)];
      txns.push({
        id: `pay_${(counter++).toString(36).toUpperCase()}${Math.floor(rng() * 1e6).toString(36).toUpperCase()}`,
        amount,
        currency: "INR",
        status,
        method: pick(rng, METHOD_WEIGHTS),
        customer: `${first} ${last}`,
        email: `${first.toLowerCase()}.${last.toLowerCase()}@example.com`,
        description: "Razor subscription",
        createdAt: new Date(ts).toISOString(),
      });
    }
  }
  return txns.sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt));
}

// module-level singletons (survive within a warm serverless instance)
const g = globalThis as unknown as { __seed?: Transaction[]; __live?: Transaction[] };
if (!g.__seed) g.__seed = generateSeed();
if (!g.__live) g.__live = [];

export function getTransactions(): Transaction[] {
  return [...(g.__live ?? []), ...(g.__seed ?? [])];
}

export function addTransaction(txn: Transaction): void {
  g.__live!.unshift(txn);
}

const METHOD_LABELS: Record<string, string> = {
  upi: "UPI", card: "Card", netbanking: "Netbanking", wallet: "Wallet",
};
const STATUS_LABELS: Record<string, string> = {
  captured: "Captured", failed: "Failed", refunded: "Refunded",
};

export function computeMetrics(): Metrics {
  const txns = getTransactions();
  const captured = txns.filter((t) => t.status === "captured");
  const totalRevenue = captured.reduce((s, t) => s + t.amount, 0);
  const refundedAmount = txns.filter((t) => t.status === "refunded").reduce((s, t) => s + t.amount, 0);
  const totalTransactions = txns.length;
  const successRate = totalTransactions ? captured.length / totalTransactions : 0;
  const avgOrderValue = captured.length ? Math.round(totalRevenue / captured.length) : 0;

  // 14-day revenue series
  const now = Date.now();
  const series: RevenuePoint[] = [];
  for (let d = 13; d >= 0; d--) {
    const day = new Date(now - d * 86400000);
    const key = day.toISOString().slice(0, 10);
    const dayTxns = captured.filter((t) => t.createdAt.slice(0, 10) === key);
    series.push({
      date: key,
      revenue: dayTxns.reduce((s, t) => s + t.amount, 0),
      count: dayTxns.length,
    });
  }

  const methodBreakdown: Breakdown[] = Object.keys(METHOD_LABELS).map((m) => {
    const rows = captured.filter((t) => t.method === m);
    return { key: m, label: METHOD_LABELS[m], count: rows.length, revenue: rows.reduce((s, t) => s + t.amount, 0) };
  }).filter((b) => b.count > 0).sort((a, b) => b.revenue - a.revenue);

  const statusBreakdown: Breakdown[] = Object.keys(STATUS_LABELS).map((s) => {
    const rows = txns.filter((t) => t.status === s);
    return { key: s, label: STATUS_LABELS[s], count: rows.length, revenue: rows.reduce((sum, t) => sum + t.amount, 0) };
  }).filter((b) => b.count > 0);

  // deltas: last 7 days vs prior 7 days
  const wk = (from: number, to: number) => {
    const lo = now - from * 86400000;
    const hi = now - to * 86400000;
    return txns.filter((t) => {
      const ts = +new Date(t.createdAt);
      return ts >= lo && ts < hi;
    });
  };
  const cur = wk(7, 0);
  const prev = wk(14, 7);
  const rev = (arr: Transaction[]) => arr.filter((t) => t.status === "captured").reduce((s, t) => s + t.amount, 0);
  const rate = (arr: Transaction[]) => (arr.length ? arr.filter((t) => t.status === "captured").length / arr.length : 0);
  const aov = (arr: Transaction[]) => {
    const c = arr.filter((t) => t.status === "captured");
    return c.length ? rev(arr) / c.length : 0;
  };
  const pctChange = (a: number, b: number) => (b === 0 ? (a > 0 ? 100 : 0) : ((a - b) / b) * 100);

  return {
    totalRevenue,
    totalTransactions,
    successRate,
    avgOrderValue,
    refundedAmount,
    revenueSeries: series,
    methodBreakdown,
    statusBreakdown,
    deltas: {
      revenue: pctChange(rev(cur), rev(prev)),
      transactions: pctChange(cur.length, prev.length),
      successRate: pctChange(rate(cur), rate(prev)),
      avgOrderValue: pctChange(aov(cur), aov(prev)),
    },
  };
}
