import "server-only";

// Groq LLM client (OpenAI-compatible). Server-side only — the key never
// reaches the browser; the frontend calls /api/llm/* which proxies to this.

const KEY = process.env.GROQ_API_KEY;
const BASE = "https://api.groq.com/openai/v1";
const DEFAULT_MODEL = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

export function isGroqConfigured(): boolean {
  return Boolean(KEY);
}

export interface GroqMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export async function groqChat(
  messages: GroqMessage[],
  opts?: { model?: string; temperature?: number; json?: boolean; maxTokens?: number },
): Promise<string> {
  if (!KEY) throw new Error("GROQ_API_KEY not set");
  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${KEY}` },
    body: JSON.stringify({
      model: opts?.model || DEFAULT_MODEL,
      messages,
      temperature: opts?.temperature ?? 0.4,
      max_tokens: opts?.maxTokens ?? 1024,
      ...(opts?.json ? { response_format: { type: "json_object" } } : {}),
    }),
    signal: AbortSignal.timeout(30000),
  });
  if (!res.ok) throw new Error(`Groq ${res.status}: ${await res.text().catch(() => "")}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? "";
}

/** Convenience: chat expecting a JSON object back, parsed. */
export async function groqJson<T = unknown>(
  messages: GroqMessage[],
  opts?: { model?: string; temperature?: number; maxTokens?: number },
): Promise<T> {
  const raw = await groqChat(messages, { ...opts, json: true });
  return JSON.parse(raw) as T;
}
