import { Handshake, IndianRupee, Receipt, Users, Wifi } from "lucide-react";
import type { EventStats } from "@/lib/types";
import { formatINR, formatNumber } from "@/lib/format";
import { StatCard } from "@/components/stat-card";
import { StatusPill } from "@/components/brand/status-pill";

/**
 * Live event metrics. Pass `stats={null}` to render skeleton values
 * (StatCard handles the skeleton when its value is null).
 */
export function StatRow({ stats }: { stats: EventStats | null }) {
  const cards: {
    label: string;
    icon: typeof Users;
    value: string | number | null;
    hint: string;
  }[] = [
    { label: "Attendees", icon: Users, value: stats ? formatNumber(stats.attendees) : null, hint: "in the room" },
    { label: "Online now", icon: Wifi, value: stats ? formatNumber(stats.online) : null, hint: "agents active" },
    {
      label: "Connections",
      icon: Handshake,
      value: stats ? formatNumber(stats.connectionsMade) : null,
      hint: "intros made",
    },
    {
      label: "Deals closed",
      icon: Receipt,
      value: stats ? formatNumber(stats.dealsClosed) : null,
      hint: "via Razorpay",
    },
    {
      label: "GMV",
      icon: IndianRupee,
      value: stats ? formatINR(stats.gmvPaise, { compact: true }) : null,
      hint: "brokered",
    },
  ];

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-2 border-b border-border pb-2.5">
        <StatusPill label="LIVE READOUT // METRICS" />
        <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
          {cards.length} SIGNALS
        </span>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {cards.map((c) => (
          <StatCard key={c.label} label={c.label} value={c.value} hint={c.hint} icon={c.icon} />
        ))}
      </div>
    </section>
  );
}
