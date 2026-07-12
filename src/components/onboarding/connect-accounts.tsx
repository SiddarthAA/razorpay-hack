"use client";

import { ArrowRight, Check } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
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

  return (
    <div className="space-y-5">
      <div className="space-y-3">
        {PROVIDERS.map(({ key, label, handle, Icon }) => {
          const connected = Boolean(data[key]);
          return (
            <div
              key={key}
              className={cn(
                "flex items-center gap-3 rounded-xl border bg-card p-4 transition-colors",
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
                <p className="font-medium">{label}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {connected ? `@${data[key]}` : `Import your ${label} profile`}
                </p>
              </div>
              {connected ? (
                <span className="inline-flex items-center gap-1 text-sm font-medium text-success">
                  <Check className="size-4" /> Connected
                </span>
              ) : (
                <Button
                  variant="outline"
                  size="sm"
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

      <p className="text-center text-xs text-muted-foreground">
        {connectedCount > 0
          ? `Nice — your agent imported ${connectedCount} ${connectedCount === 1 ? "account" : "accounts"}.`
          : "Optional — your agent can represent you without these."}
      </p>

      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" className="text-muted-foreground" onClick={onNext}>
          Skip for now
        </Button>
        <Button onClick={onNext}>
          Continue
          <ArrowRight />
        </Button>
      </div>
    </div>
  );
}
