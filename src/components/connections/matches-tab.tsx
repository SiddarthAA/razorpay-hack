"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, X, Loader2, Sparkles, Handshake, IndianRupee } from "lucide-react";
import type { Match, Transaction } from "@/lib/types";
import { formatINR } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ProfileCard } from "@/components/profile-card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { EmptyState } from "@/components/connections/empty-state";
import { ProfileCardListSkeleton } from "@/components/connections/skeletons";

type Pending = "approve" | "decline" | "pay" | null;

function ScoreBadge({ score }: { score: number }) {
  const strong = score >= 85;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold",
        strong ? "border-success/25 bg-success/10 text-success" : "border-primary/25 bg-primary/10 text-primary",
      )}
    >
      <Sparkles className="size-3" />
      {score}% match
    </span>
  );
}

function MatchCard({ match, onResolve }: { match: Match; onResolve: (id: string) => void }) {
  const [pending, setPending] = useState<Pending>(null);
  const { suggestedAction: action, otherProfile } = match;

  async function resolve(actionType: "approve" | "decline") {
    if (pending) return;
    setPending(actionType);
    try {
      const res = await fetch("/api/matches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: match.id, action: actionType }),
      });
      if (!res.ok) throw new Error();
      if (actionType === "approve") {
        toast.success(`Connected with ${otherProfile.fullName}`, {
          description: "Say hi — your agents already broke the ice.",
        });
      } else {
        toast(`Passed on ${otherProfile.fullName}`);
      }
      onResolve(match.id);
    } catch {
      toast.error("Something went wrong. Please try again.");
      setPending(null);
    }
  }

  async function pay() {
    if (pending || action.type !== "transaction" || !action.amountPaise) return;
    setPending("pay");
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          toProfileId: otherProfile.id,
          amountPaise: action.amountPaise,
          description: action.description || action.label,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { transaction?: Transaction; error?: string };
      if (!res.ok || !data.transaction) throw new Error(data.error || "Payment link failed");
      toast.success(`Payment link ready for ${otherProfile.fullName}`, {
        description: `${formatINR(action.amountPaise)} · ${action.description || action.label}`,
        action: data.transaction.paymentUrl
          ? { label: "Open", onClick: () => window.open(data.transaction!.paymentUrl, "_blank", "noopener,noreferrer") }
          : undefined,
      });
      if (data.transaction.paymentUrl) window.open(data.transaction.paymentUrl, "_blank", "noopener,noreferrer");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Payment link failed");
    } finally {
      setPending((p) => (p === "pay" ? null : p));
    }
  }

  const busy = pending !== null;

  return (
    <ProfileCard profile={otherProfile}>
      <div className="flex flex-col gap-3">
        <Separator />
        <div className="flex flex-wrap items-center gap-2">
          <ScoreBadge score={match.score} />
          {action.type === "intro" && (
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2 py-0.5 text-xs text-muted-foreground">
              <Handshake className="size-3" />
              {action.label}
            </span>
          )}
          {action.type === "service" && (
            <span className="inline-flex items-center gap-1 rounded-full border border-border bg-muted/40 px-2 py-0.5 text-xs text-muted-foreground">
              <Sparkles className="size-3" />
              {action.label}
            </span>
          )}
        </div>

        <p className="text-sm leading-relaxed text-muted-foreground">{match.rationale}</p>

        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {action.type === "transaction" && action.amountPaise != null && (
            <Button size="sm" onClick={pay} disabled={busy}>
              {pending === "pay" ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <IndianRupee className="size-3.5" />
              )}
              Pay {formatINR(action.amountPaise)}
            </Button>
          )}
          <div className="ml-auto flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => resolve("decline")} disabled={busy}>
              {pending === "decline" ? <Loader2 className="size-3.5 animate-spin" /> : <X className="size-3.5" />}
              Decline
            </Button>
            <Button size="sm" onClick={() => resolve("approve")} disabled={busy}>
              {pending === "approve" ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
              Approve
            </Button>
          </div>
        </div>
      </div>
    </ProfileCard>
  );
}

export function MatchesTab() {
  const [matches, setMatches] = useState<Match[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/matches")
      .then((r) => r.json())
      .then((d: { matches: Match[] }) => {
        if (active) setMatches(d.matches ?? []);
      })
      .catch(() => active && setError(true));
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <EmptyState
        icon={X}
        title="Couldn't load matches"
        description="Your agent hit a snag reaching the matchmaker. Refresh to try again."
      />
    );
  }

  if (matches === null) return <ProfileCardListSkeleton count={3} />;

  const pendingMatches = matches.filter((m) => m.status === "pending");

  if (pendingMatches.length === 0) {
    return (
      <EmptyState
        icon={Sparkles}
        title="No pending matches"
        description="Your agent is still mingling. New introductions will land here as it finds people worth meeting."
      />
    );
  }

  return (
    <div className="space-y-3">
      {pendingMatches.map((m) => (
        <MatchCard
          key={m.id}
          match={m}
          onResolve={(id) => setMatches((prev) => (prev ? prev.filter((x) => x.id !== id) : prev))}
        />
      ))}
    </div>
  );
}
