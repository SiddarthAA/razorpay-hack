"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, ExternalLink, Loader2, Send, User } from "lucide-react";
import type { ChatMessage } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";

interface Msg extends ChatMessage {
  executed?: { type: string; summary: string; url?: string }[];
  source?: string;
}

const SUGGESTIONS = [
  "What's my revenue this week?",
  "Which payment method is most popular?",
  "Create a payment link for ₹2500 for onboarding",
  "What's my success rate?",
];

export default function AgentPage() {
  const [messages, setMessages] = useState<Msg[]>([
    {
      role: "assistant",
      content:
        "Hi, I'm Hermes — your payments copilot. Ask about your revenue and transactions, or tell me to create a payment link.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, loading]);

  async function send(text: string) {
    const content = text.trim();
    if (!content || loading) return;
    const history = messages.map(({ role, content }) => ({ role, content }));
    setMessages((m) => [...m, { role: "user", content }]);
    setInput("");
    setLoading(true);
    try {
      const res = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: content, history }),
      });
      const data = await res.json();
      setMessages((m) => [
        ...m,
        { role: "assistant", content: data.reply || "…", executed: data.executed, source: data.source },
      ]);
    } catch {
      setMessages((m) => [...m, { role: "assistant", content: "Sorry — I couldn't reach the brain. Try again." }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="animate-fade-up mx-auto flex h-[calc(100vh-11rem)] max-w-3xl flex-col">
      <header className="mb-4 flex items-center gap-3">
        <div className="grid size-10 place-items-center rounded-xl bg-primary/15 text-primary">
          <Bot className="size-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight">Hermes</h1>
          <p className="text-sm text-muted-foreground">AI payments copilot</p>
        </div>
      </header>

      <div ref={scrollRef} className="flex-1 space-y-4 overflow-y-auto rounded-xl border bg-card/40 p-4">
        {messages.map((msg, i) => (
          <div key={i} className={cn("flex gap-3", msg.role === "user" && "flex-row-reverse")}>
            <div
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-lg",
                msg.role === "user" ? "bg-secondary" : "bg-primary/15 text-primary",
              )}
            >
              {msg.role === "user" ? <User className="size-4" /> : <Bot className="size-4" />}
            </div>
            <div className={cn("max-w-[80%] space-y-2", msg.role === "user" && "items-end text-right")}>
              <div
                className={cn(
                  "inline-block rounded-2xl px-4 py-2.5 text-sm",
                  msg.role === "user" ? "bg-primary text-primary-foreground" : "bg-secondary",
                )}
              >
                {msg.content}
              </div>
              {msg.executed?.map((e, j) => (
                <a
                  key={j}
                  href={e.url}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-2 rounded-lg border bg-background px-3 py-2 text-sm hover:border-primary/40"
                >
                  <ExternalLink className="size-4 text-primary" />
                  <span className="flex-1 truncate">{e.summary}</span>
                </a>
              ))}
              {msg.source && msg.role === "assistant" && i > 0 && (
                <div><Badge variant="outline" className="text-[10px]">via {msg.source}</Badge></div>
              )}
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-3">
            <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary">
              <Bot className="size-4" />
            </div>
            <div className="inline-flex items-center rounded-2xl bg-secondary px-4 py-3">
              <Loader2 className="size-4 animate-spin text-muted-foreground" />
            </div>
          </div>
        )}
      </div>

      {messages.length <= 1 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => send(s)}
              className="rounded-full border bg-card px-3 py-1.5 text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
            >
              {s}
            </button>
          ))}
        </div>
      )}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="mt-3 flex gap-2"
      >
        <Input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Hermes about your payments…"
          disabled={loading}
        />
        <Button type="submit" size="icon" disabled={loading || !input.trim()} aria-label="Send">
          <Send className="size-4" />
        </Button>
      </form>
    </div>
  );
}
