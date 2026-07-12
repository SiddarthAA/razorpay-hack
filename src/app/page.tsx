"use client";

import { useEffect, useState } from "react";
import type { EventInfo, EventStats } from "@/lib/types";
import { EventHero } from "@/components/overview/event-hero";
import { StatRow } from "@/components/overview/stat-row";
import { RoomSection } from "@/components/overview/room-section";

export default function OverviewPage() {
  const [event, setEvent] = useState<EventInfo | null>(null);
  const [stats, setStats] = useState<EventStats | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await fetch("/api/stats", { signal: controller.signal });
        const data = (await res.json()) as { event: EventInfo; stats: EventStats };
        setEvent(data.event);
        setStats(data.stats);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          // Leave hero/stats in their skeleton state on failure.
        }
      }
    })();
    return () => controller.abort();
  }, []);

  return (
    <div className="animate-fade-up space-y-8">
      <EventHero event={event} />
      <StatRow stats={stats} />
      <RoomSection />
    </div>
  );
}
