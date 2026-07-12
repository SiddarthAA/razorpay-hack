"use client";

import { ArrowRight, Check, Ticket } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { GithubIcon, LinkedinIcon, XIcon } from "@/components/social-icons";
import type { WizardData } from "./types";

// Mocked account import. Each provider stores a sample handle in the wizard state.
const PROVIDERS = [
  { key: "githubHandle", label: "GitHub", handle: "aarav-sharma", Icon: GithubIcon },
  { key: "linkedinHandle", label: "LinkedIn", handle: "aarav-sharma", Icon: LinkedinIcon },
  { key: "twitterHandle", label: "X", handle: "aaravbuilds", Icon: XIcon },
] as const;

export function ConnectAccounts({
  data,
  onConnect,
  onNext,
}: {
  data: WizardData;
  onConnect: (key: keyof WizardData, handle: string) => void;
  onNext: () => void;
}) {
  const connectedCount = PROVIDERS.filter((p) => data[p.key]).length;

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
        {PROVIDERS.map(({ key, label, handle, Icon }) => {
          const connected = Boolean(data[key]);
          return (
            <div
              key={key}
              className={cn(
                "flex items-center gap-3 rounded-xl border bg-secondary/30 p-3.5 transition-colors",
                connected ? "border-success/40 bg-success/5" : "hover:border-primary/40",
              )}
            >
              <div
                className={cn(
                  "grid size-10 shrink-0 place-items-center rounded-lg",
                  connected ? "bg-success/10 text-success" : "bg-secondary text-foreground",
                )}
              >
                <Icon className="size-5" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-xs uppercase tracking-[0.14em]">{label}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {connected ? `@${data[key]}` : `Import your ${label} profile`}
                </p>
              </div>
              {connected ? (
                <span className="inline-flex items-center gap-1 font-mono text-[11px] uppercase tracking-[0.14em] text-success">
                  <Check className="size-3.5" /> Connected
                </span>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
                  className="rounded-full"
                  onClick={() => {
                    onConnect(key, handle);
                    toast.success(`Imported from ${label}`);
                  }}
                >
                  Connect
                </Button>
              )}
            </div>
          );
        })}
      </div>

      <p className="text-center font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
        {connectedCount > 0
          ? `Agent imported ${connectedCount} ${connectedCount === 1 ? "account" : "accounts"}`
          : "Optional — your agent can represent you without these"}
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
