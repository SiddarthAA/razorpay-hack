// In-memory demo data layer. Source of truth for the base (runs with zero
// Supabase keys). Swap these accessors for Supabase queries in v0.2 — the API
// routes and UI stay the same.

import type {
  Connection,
  EventInfo,
  EventStats,
  Match,
  Profile,
  Settings,
  Transaction,
} from "./types";

export const CURRENT_USER_ID = "me";

export const EVENT: EventInfo = {
  id: "evt_blrtech_2026",
  name: "BLR Tech Summit 2026",
  venue: "KTPO, Whitefield · Bengaluru",
  startsAt: "2026-07-12T09:00:00+05:30",
  endsAt: "2026-07-12T18:00:00+05:30",
};

function daysAgo(h: number) {
  return new Date(Date.now() - h * 3600_000).toISOString();
}

const ME: Profile = {
  id: CURRENT_USER_ID,
  fullName: "Sid Anand",
  headline: "Building an AI matchmaker for events",
  bio: "Full-stack dev, ex-fintech. Love agents, payments infra, and shipping fast.",
  company: "Razor",
  role: "Founder / Engineer",
  location: "Bengaluru",
  persona: "founder",
  githubUrl: "https://github.com/SiddarthAA",
  offers: ["Next.js builds", "payments integration", "AI agents"],
  wants: ["design partner", "early users", "GTM advice"],
  interests: ["agents", "fintech", "devtools"],
  intent: "Find my first 10 users and a design collaborator.",
  onboarded: true,
  online: true,
  createdAt: daysAgo(30 * 24),
};

const ATTENDEES: Profile[] = [
  {
    id: "att_ria", fullName: "Ria Menon", headline: "Sells n8n & Make automations for ops teams",
    bio: "I set up no-code automations that save teams 20+ hrs/week. 40+ clients shipped.",
    company: "FlowForge", role: "Automation consultant", location: "Bengaluru", persona: "freelancer",
    githubUrl: "https://github.com/riamenon", linkedinUrl: "https://linkedin.com/in/riamenon",
    offers: ["n8n automations", "workflow audits", "Zapier→n8n migration"],
    wants: ["SaaS clients", "a technical cofounder"], interests: ["no-code", "ops", "ai"],
    intent: "Land 3 new automation retainers.", onboarded: true, online: true, createdAt: daysAgo(50),
  },
  {
    id: "att_arjun", fullName: "Arjun Rao", headline: "Seed investor @ Kettle Capital",
    bio: "Writing ₹25L–₹2Cr cheques into devtools & AI infra. 30 investments, 4 exits.",
    company: "Kettle Capital", role: "Partner", location: "Mumbai", persona: "investor",
    linkedinUrl: "https://linkedin.com/in/arjunrao", twitterUrl: "https://x.com/arjunrao",
    offers: ["seed capital", "GTM intros", "hiring help"], wants: ["AI infra founders", "devtools startups"],
    interests: ["devtools", "ai-infra", "payments"], intent: "Meet 5 pre-seed founders in AI infra.",
    onboarded: true, online: true, createdAt: daysAgo(120),
  },
  {
    id: "att_neha", fullName: "Neha Kapoor", headline: "Product designer, ex-Razorpay",
    bio: "I design fintech products people trust. Shipped checkout flows used by millions.",
    company: "Freelance", role: "Product Designer", location: "Bengaluru", persona: "designer",
    linkedinUrl: "https://linkedin.com/in/nehakapoor",
    offers: ["product design", "design systems", "checkout UX"], wants: ["a founding-designer role", "equity gigs"],
    interests: ["fintech", "design-systems", "ux"], intent: "Find a founding-designer opportunity.",
    onboarded: true, online: true, createdAt: daysAgo(80),
  },
  {
    id: "att_vikram", fullName: "Vikram Shetty", headline: "Backend engineer, distributed systems",
    bio: "Scaled payments at 10k TPS. Go, Rust, Kafka. Looking for a hard problem.",
    company: "StreamPay", role: "Staff Engineer", location: "Hyderabad", persona: "engineer",
    githubUrl: "https://github.com/vikramshetty",
    offers: ["backend architecture", "scaling advice", "code reviews"], wants: ["a founder to build with", "AI side-projects"],
    interests: ["distributed-systems", "payments", "rust"], intent: "Find a cofounder for a payments idea.",
    onboarded: true, online: false, createdAt: daysAgo(65),
  },
  {
    id: "att_ananya", fullName: "Ananya Iyer", headline: "Founder @ LeadLoop (AI SDR)",
    bio: "Building an AI sales-dev-rep. ₹40L ARR, 12 people. Hiring + raising.",
    company: "LeadLoop", role: "CEO", location: "Bengaluru", persona: "founder",
    linkedinUrl: "https://linkedin.com/in/ananyaiyer", twitterUrl: "https://x.com/ananyai",
    offers: ["SaaS GTM playbook", "hiring referrals"], wants: ["Series A intros", "senior React engineer"],
    interests: ["ai-sales", "gtm", "saas"], intent: "Meet Series A investors and senior engineers.",
    onboarded: true, online: true, createdAt: daysAgo(200),
  },
  {
    id: "att_karthik", fullName: "Karthik Nair", headline: "Indie hacker · Chrome extensions",
    bio: "$8k MRR across 3 extensions. Solo. Great at distribution and SEO.",
    company: "Solo", role: "Indie founder", location: "Kochi", persona: "founder",
    githubUrl: "https://github.com/karthiknair", twitterUrl: "https://x.com/karthikbuilds",
    offers: ["distribution advice", "SEO", "extension dev"], wants: ["a marketing cofounder", "API partners"],
    interests: ["indie-hacking", "seo", "growth"], intent: "Find distribution partnerships.",
    onboarded: true, online: true, createdAt: daysAgo(45),
  },
  {
    id: "att_priya", fullName: "Priya Deshmukh", headline: "DevRel @ VectorDB Inc",
    bio: "I help devs build with vector search. Talks, demos, docs. Big community.",
    company: "VectorDB Inc", role: "Head of DevRel", location: "Pune", persona: "other",
    linkedinUrl: "https://linkedin.com/in/priyadeshmukh", twitterUrl: "https://x.com/priyadev",
    offers: ["community reach", "conference slots", "RAG advice"], wants: ["AI startups to feature", "demo apps"],
    interests: ["rag", "devrel", "community"], intent: "Find AI apps to spotlight.",
    onboarded: true, online: true, createdAt: daysAgo(95),
  },
  {
    id: "att_rahul", fullName: "Rahul Verma", headline: "Freelance React/Next.js dev",
    bio: "Ship polished frontends fast. 6 yrs, 30+ projects. Available for contracts.",
    company: "Freelance", role: "Frontend Engineer", location: "Delhi", persona: "freelancer",
    githubUrl: "https://github.com/rahulverma",
    offers: ["React/Next.js dev", "UI implementation", "perf audits"], wants: ["contract work", "a product to join"],
    interests: ["react", "frontend", "webperf"], intent: "Book my next 2 contracts.",
    onboarded: true, online: false, createdAt: daysAgo(38),
  },
  {
    id: "att_meera", fullName: "Meera Krishnan", headline: "Growth marketer for B2B SaaS",
    bio: "Took 2 startups from ₹0→₹1Cr ARR. Paid, content, lifecycle.",
    company: "Freelance", role: "Growth Lead", location: "Bengaluru", persona: "other",
    linkedinUrl: "https://linkedin.com/in/meerak",
    offers: ["growth strategy", "paid ads setup", "lifecycle emails"], wants: ["SaaS founders", "a full-time role"],
    interests: ["growth", "b2b", "saas"], intent: "Meet founders who need growth help.",
    onboarded: true, online: true, createdAt: daysAgo(70),
  },
  {
    id: "att_dev", fullName: "Dev Patel", headline: "CS student · ML enthusiast",
    bio: "Final-year, built 3 hackathon-winning AI apps. Looking for internships.",
    company: "IIT Hyderabad", role: "Student", location: "Hyderabad", persona: "student",
    githubUrl: "https://github.com/devpatel",
    offers: ["ML prototyping", "energy + late nights"], wants: ["internship", "mentorship"],
    interests: ["ml", "hackathons", "research"], intent: "Land an AI internship.",
    onboarded: true, online: true, createdAt: daysAgo(20),
  },
  {
    id: "att_sana", fullName: "Sana Sheikh", headline: "Founder @ PayKit (payments API)",
    bio: "Developer-first payments orchestration. Live in 3 countries. Raising seed.",
    company: "PayKit", role: "CEO", location: "Bengaluru", persona: "founder",
    linkedinUrl: "https://linkedin.com/in/sanasheikh", githubUrl: "https://github.com/sanasheikh",
    offers: ["payments API credits", "fintech intros"], wants: ["seed investors", "design partners"],
    interests: ["payments", "fintech", "api"], intent: "Close my seed round.",
    onboarded: true, online: true, createdAt: daysAgo(150),
  },
  {
    id: "att_imran", fullName: "Imran Q", headline: "AI automations agency owner",
    bio: "We build custom GPT + n8n workflows for enterprises. 8-person team.",
    company: "Nexus AI", role: "Founder", location: "Bengaluru", persona: "founder",
    linkedinUrl: "https://linkedin.com/in/imranq",
    offers: ["enterprise AI builds", "subcontracting work"], wants: ["freelance builders", "referral partners"],
    interests: ["automation", "enterprise", "ai"], intent: "Recruit freelance builders and partners.",
    onboarded: true, online: false, createdAt: daysAgo(110),
  },
];

// ---- mutable store (survives within a warm process) ----
type Store = {
  me: Profile;
  attendees: Profile[];
  settings: Settings;
  matches: Match[];
  connections: Connection[];
  transactions: Transaction[];
};

function buildStore(): Store {
  const byId = (id: string) => ATTENDEES.find((a) => a.id === id)!;
  const settings: Settings = {
    autoApprove: false,
    autoApproveLimitPaise: 200000,
    spendLimitPaise: 1000000,
    discoverable: true,
  };
  const matches: Match[] = [
    {
      id: "match_1", otherProfileId: "att_ria", otherProfile: byId("att_ria"), score: 94,
      rationale: "Ria sells n8n automations and you want to move faster on ops — she can automate your onboarding while you help her land SaaS clients.",
      suggestedAction: { type: "transaction", label: "Buy an n8n automation setup", amountPaise: 1500000, description: "Automate lead capture → CRM → welcome flow" },
      status: "pending", createdAt: daysAgo(1),
    },
    {
      id: "match_2", otherProfileId: "att_neha", otherProfile: byId("att_neha"), score: 91,
      rationale: "You want a design collaborator; Neha is ex-Razorpay looking for a founding-designer role. Strong fit for equity work.",
      suggestedAction: { type: "intro", label: "Set up a coffee chat" },
      status: "pending", createdAt: daysAgo(1),
    },
    {
      id: "match_3", otherProfileId: "att_arjun", otherProfile: byId("att_arjun"), score: 88,
      rationale: "Arjun invests in AI infra & devtools at pre-seed — exactly your stage. He wants to meet founders like you.",
      suggestedAction: { type: "intro", label: "Request a 15-min pitch slot" },
      status: "pending", createdAt: daysAgo(2),
    },
    {
      id: "match_4", otherProfileId: "att_rahul", otherProfile: byId("att_rahul"), score: 82,
      rationale: "Rahul is a freelance Next.js dev available for contracts — useful if you need to parallelize the build.",
      suggestedAction: { type: "service", label: "Discuss a build contract" },
      status: "pending", createdAt: daysAgo(3),
    },
    {
      id: "match_5", otherProfileId: "att_priya", otherProfile: byId("att_priya"), score: 79,
      rationale: "Priya runs DevRel at VectorDB and wants AI apps to spotlight — a channel for your first users.",
      suggestedAction: { type: "intro", label: "Pitch a demo feature" },
      status: "pending", createdAt: daysAgo(3),
    },
  ];
  const connections: Connection[] = [
    { id: "conn_1", otherProfile: byId("att_ananya"), connectedAt: daysAgo(4), note: "Swapped GTM notes." },
    { id: "conn_2", otherProfile: byId("att_karthik"), connectedAt: daysAgo(6), note: "Talking distribution." },
    { id: "conn_3", otherProfile: byId("att_sana"), connectedAt: daysAgo(9) },
  ];
  const transactions: Transaction[] = [
    { id: "txn_1", direction: "outgoing", counterparty: byId("att_ria"), amountPaise: 500000, description: "Discovery call + workflow audit", status: "captured", createdAt: daysAgo(5) },
    { id: "txn_2", direction: "incoming", counterparty: byId("att_dev"), amountPaise: 250000, description: "ML prototype for demo", status: "captured", createdAt: daysAgo(7) },
    { id: "txn_3", direction: "outgoing", counterparty: byId("att_neha"), amountPaise: 800000, description: "Landing page redesign", status: "pending", createdAt: daysAgo(1) },
  ];
  return { me: { ...ME }, attendees: [...ATTENDEES], settings, matches, connections, transactions };
}

const g = globalThis as unknown as { __razorStore?: Store };
if (!g.__razorStore) g.__razorStore = buildStore();
const store = g.__razorStore;

// ---- accessors ----
export const getEvent = (): EventInfo => EVENT;
export const getCurrentProfile = (): Profile => store.me;
export const getAttendees = (): Profile[] => store.attendees.filter((a) => a.id !== store.me.id);
export const getProfile = (id: string): Profile | undefined =>
  id === store.me.id ? store.me : store.attendees.find((a) => a.id === id);
export const getSettings = (): Settings => store.settings;
export const getMatches = (): Match[] => store.matches;
export const getConnections = (): Connection[] => store.connections;
export const getTransactions = (): Transaction[] => store.transactions;

export function updateProfile(patch: Partial<Profile>): Profile {
  store.me = { ...store.me, ...patch, id: store.me.id };
  return store.me;
}

export function updateSettings(patch: Partial<Settings>): Settings {
  store.settings = { ...store.settings, ...patch };
  return store.settings;
}

export function setMatchStatus(id: string, status: Match["status"]): Match | undefined {
  const match = store.matches.find((m) => m.id === id);
  if (!match) return undefined;
  match.status = status;
  if (status === "approved" && !store.connections.some((c) => c.otherProfile.id === match.otherProfileId)) {
    store.connections.unshift({
      id: `conn_${Date.now().toString(36)}`,
      otherProfile: match.otherProfile,
      connectedAt: new Date().toISOString(),
    });
  }
  return match;
}

export function addTransaction(txn: Transaction): Transaction {
  store.transactions.unshift(txn);
  return txn;
}

export function getStats(): EventStats {
  const attendees = store.attendees.length + 1;
  const online = store.attendees.filter((a) => a.online).length + (store.me.online ? 1 : 0);
  const captured = store.transactions.filter((t) => t.status === "captured");
  return {
    attendees,
    online,
    connectionsMade: store.connections.length,
    dealsClosed: captured.length,
    gmvPaise: captured.reduce((s, t) => s + t.amountPaise, 0),
  };
}
