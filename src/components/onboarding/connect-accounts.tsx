"use client";

import { ArrowRight, Ticket } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LinkedinIcon, XIcon } from "@/components/social-icons";
import type { WizardData } from "./types";

// Optional social handles the user types in to enrich their profile.
const SOCIALS = [
  { key: "linkedinHandle", label: "LinkedIn", prefix: "in/", placeholder: "your-username", Icon: LinkedinIcon },
  { key: "twitterHandle", label: "X", prefix: "@", placeholder: "yourhandle", Icon: XIcon },
] as const;

export function ConnectAccounts({
  data,
  onConnect,
  onNext,
}: {
  data: WizardData;
  onConnect: (key: keyof WizardData, value: string) => void;
  onNext: () => void;
}) {
  const hasCode = Boolean(data.eventCode.trim());

  return (
    <div className="space-y-5">
      {/* Event code — the required access key, styled as a terminal input */}
      <div className="rounded-xl border border-primary/40 bg-primary/5 p-4">
        <div className="flex items-center justify-between">
          <label
            htmlFor="eventCode"
            className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-primary"
          >
            <Ticket className="size-3.5" /> Event code
          </label>
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
            Required
          </span>
        </div>
        <p className="mt-1.5 text-xs text-muted-foreground">
          Enter the code from the organiser to join the room (e.g. BLR2026).
        </p>
        <div className="mt-2.5 flex items-center gap-2 rounded-lg border border-primary/30 bg-background/60 px-3 transition-colors focus-within:border-primary/60 focus-within:ring-1 focus-within:ring-primary/40">
          <span className="font-mono text-sm text-primary/70" aria-hidden>
            &gt;
          </span>
          <Input
            id="eventCode"
            value={data.eventCode}
            onChange={(e) => onConnect("eventCode", e.target.value)}
            placeholder="EVENT-CODE"
            autoCapitalize="characters"
            className="h-11 border-0 bg-transparent px-0 font-mono text-base uppercase tracking-[0.2em] placeholder:tracking-[0.2em] focus-visible:border-0 focus-visible:ring-0 dark:bg-transparent"
          />
        </div>
      </div>

      <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
        // Linked accounts · optional
      </p>

      <div className="space-y-3">
        {SOCIALS.map(({ key, label, prefix, placeholder, Icon }) => (
          <div key={key} className="rounded-xl border bg-secondary/30 p-3.5">
            <label
              htmlFor={key}
              className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground"
            >
              <Icon className="size-3.5" /> {label} username
            </label>
            <div className="mt-2 flex items-center gap-2 rounded-lg border border-border bg-background/60 px-3 transition-colors focus-within:border-primary/60 focus-within:ring-1 focus-within:ring-primary/40">
              <span className="font-mono text-sm text-primary/60" aria-hidden>
                {prefix}
              </span>
              <Input
                id={key}
                value={data[key]}
                onChange={(e) => onConnect(key, e.target.value)}
                placeholder={placeholder}
                autoComplete="off"
                autoCapitalize="none"
                className="h-10 border-0 bg-transparent px-0 font-mono text-sm focus-visible:border-0 focus-visible:ring-0 dark:bg-transparent"
              />
            </div>
          </div>
        ))}
      </div>

      <p className="flex items-center gap-1.5 text-center font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
        <span className="text-primary" aria-hidden>
          ✦
        </span>
        Optional — used to enrich your profile.
      </p>

      <div className="flex items-center justify-end gap-3">
        <Button className="rounded-full" onClick={onNext} disabled={!hasCode}>
          Continue
          <ArrowRight />
        </Button>
      </div>
    </div>
  );
}
