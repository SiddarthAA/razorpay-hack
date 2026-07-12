"use client";

import { useEffect, useState } from "react";
import { Handshake, Sparkles, X, Plus } from "lucide-react";
import type { Connection } from "@/lib/types";
import { timeAgo } from "@/lib/format";
import { ProfileCard } from "@/components/profile-card";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { EmptyState } from "@/components/connections/empty-state";
import { ProfileCardListSkeleton } from "@/components/connections/skeletons";
import { DealForm } from "@/components/connections/deal-form";

function ConnectionCard({ connection }: { connection: Connection }) {
  const [dealOpen, setDealOpen] = useState(false);
  const { otherProfile } = connection;

  return (
    <ProfileCard profile={otherProfile} className="relative">
      {/* "+" corner motif */}
      <Plus aria-hidden className="pointer-events-none absolute right-3 top-3 size-4 text-muted-foreground/40" />

      <div className="flex flex-col gap-3">
        <Separator />
        {connection.note && (
          <p className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
            {connection.note}
          </p>
        )}

        {dealOpen ? (
          <DealForm
            toProfileId={otherProfile.id}
            counterpartyName={otherProfile.fullName}
            onClose={() => setDealOpen(false)}
          />
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              Connected // {timeAgo(connection.connectedAt)}
            </span>
            <Button variant="outline" size="sm" className="rounded-full" onClick={() => setDealOpen(true)}>
              <Sparkles className="size-3.5" />
              Start a deal
            </Button>
          </div>
        )}
      </div>
    </ProfileCard>
  );
}

export function ConnectionsTab() {
  const [connections, setConnections] = useState<Connection[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/connections")
      .then((r) => r.json())
      .then((d: { connections: Connection[] }) => {
        if (active) setConnections(d.connections ?? []);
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
        title="Couldn't load connections"
        description="We couldn't reach your connections just now. Refresh to try again."
      />
    );
  }

  if (connections === null) return <ProfileCardListSkeleton count={3} />;

  if (connections.length === 0) {
    return (
      <EmptyState
        icon={Handshake}
        title="No connections yet"
        description="Approve a match and it'll show up here, ready for you to strike a deal."
      />
    );
  }

  return (
    <div className="space-y-3">
      {connections.map((c) => (
        <ConnectionCard key={c.id} connection={c} />
      ))}
    </div>
  );
}
