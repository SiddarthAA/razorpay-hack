"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { WizardData } from "./types";

type Field = "fullName" | "headline" | "intent" | "wants" | "offers";

const QUESTIONS: { field: Field; prompt: string; placeholder: string; hint?: string }[] = [
  {
    field: "fullName",
    prompt: "Hi! I'm your xcty agent — I'll represent you in the room. First things first, what's your full name?",
    placeholder: "e.g. Aarav Sharma",
  },
  {
    field: "headline",
    prompt: "Love it. Give me one line about you — this shows up right under your name.",
    placeholder: "e.g. Founder building AI tools for ops teams",
  },
  {
    field: "intent",
    prompt: "What brings you here? Tell me what you're hoping to get out of the event.",
    placeholder: "e.g. Find a technical co-founder and meet other founders",
  },
  {
    field: "wants",
    prompt: "What are you looking for? List a few things and separate them with commas.",
    placeholder: "e.g. co-founder, angel investors, design help",
    hint: "Separate with commas",
  },
  {
    field: "offers",
    prompt: "Last one — what can you offer others? Comma-separate these too.",
    placeholder: "e.g. React expertise, VC intros, automation setup",
    hint: "Separate with commas",
  },
];

const DONE_MESSAGE = "Perfect — I've got everything I need. Let's take a look at your profile.";

function AgentAvatar() {
  return (
    <span className="grid size-7 shrink-0 place-items-center rounded-md border border-primary/30 bg-primary/10 font-mono text-sm text-primary">
      ✦
    </span>
  );
}

function AssistantBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-end gap-2">
      <AgentAvatar />
      <div className="max-w-[80%] rounded-xl rounded-bl-sm border border-border bg-secondary px-3.5 py-2 text-sm text-secondary-foreground">
        {children}
      </div>
    </div>
  );
}

function UserBubble({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex justify-end">
      <div className="max-w-[80%] rounded-xl rounded-br-sm bg-primary px-3.5 py-2 text-sm break-words text-primary-foreground">
        {children}
      </div>
    </div>
  );
}

function TypingBubble() {
  return (
    <div className="flex items-end gap-2">
      <AgentAvatar />
      <div className="flex items-center gap-1 rounded-xl rounded-bl-sm border border-border bg-secondary px-3.5 py-3">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="size-1.5 animate-pulse-dot rounded-full bg-muted-foreground/70"
            style={{ animationDelay: `${i * 0.2}s` }}
          />
        ))}
      </div>
    </div>
  );
}

export function AgentChat({
  data,
  onAnswer,
  onNext,
  onBack,
}: {
  data: WizardData;
  onAnswer: (field: Field, value: string) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  // Resume where we left off if the user returns to this step.
  const initialIndex = (() => {
    let i = 0;
    while (i < QUESTIONS.length && data[QUESTIONS[i].field].trim()) i++;
    return i;
  })();

  const [index, setIndex] = useState(initialIndex);
  const [draft, setDraft] = useState("");
  const [typing, setTyping] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [index, typing]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const active = index < QUESTIONS.length ? QUESTIONS[index] : null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const value = draft.trim();
    if (!value || typing || !active) return;
    onAnswer(active.field, value);
    setDraft("");
    setIndex((i) => i + 1);
    setTyping(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setTyping(false), 750);
  }

  const bubbles: React.ReactNode[] = [];
  for (let i = 0; i < index; i++) {
    const q = QUESTIONS[i];
    bubbles.push(<AssistantBubble key={`a-${i}`}>{q.prompt}</AssistantBubble>);
    bubbles.push(<UserBubble key={`u-${i}`}>{data[q.field]}</UserBubble>);
  }
  if (typing) {
    bubbles.push(<TypingBubble key="typing" />);
  } else if (active) {
    bubbles.push(<AssistantBubble key="current">{active.prompt}</AssistantBubble>);
  } else {
    bubbles.push(<AssistantBubble key="done">{DONE_MESSAGE}</AssistantBubble>);
  }

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-border bg-background/40 p-4">
        <div className="mb-3 flex items-center justify-between border-b border-border pb-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          <span className="text-primary">✦ Agent.interview</span>
          <span>
            {String(index).padStart(2, "0")} / {String(QUESTIONS.length).padStart(2, "0")}
          </span>
        </div>
        <div className="flex max-h-[46vh] min-h-[280px] flex-col gap-4 overflow-y-auto pr-1">
          {bubbles}
          <div ref={bottomRef} />
        </div>
      </div>

      {typing ? null : active ? (
        <form onSubmit={submit} className="space-y-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-sm text-primary/70" aria-hidden>
              &gt;
            </span>
            <Input
              key={index}
              autoFocus
              autoComplete="off"
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder={active.placeholder}
              aria-label={active.prompt}
              className="h-11 rounded-full"
            />
            <Button
              type="submit"
              size="icon"
              className="size-11 shrink-0 rounded-full"
              disabled={!draft.trim()}
              aria-label="Send answer"
            >
              <Send />
            </Button>
          </div>
          <div className="flex items-center justify-between px-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 transition-colors hover:text-foreground"
            >
              <ArrowLeft className="size-3" /> Back
            </button>
            {active.hint && <span>{active.hint}</span>}
          </div>
        </form>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <Button
            variant="ghost"
            className="rounded-full font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground"
            onClick={onBack}
          >
            <ArrowLeft /> Back
          </Button>
          <Button className="rounded-full" onClick={onNext}>
            Review profile
            <ArrowRight />
          </Button>
        </div>
      )}
    </div>
  );
}
