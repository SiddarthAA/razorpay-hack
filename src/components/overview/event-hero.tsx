import { CalendarClock, MapPin, Plus } from "lucide-react";
import type { EventInfo } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";
import { PixelHeading } from "@/components/brand/pixel-heading";
import { SectionLabel } from "@/components/brand/section-label";
import { StatusPill } from "@/components/brand/status-pill";
import { Mesh } from "@/components/brand/mesh";

/**
 * Compact hero for the Event Overview ("the room"). Shows the event name,
 * venue and start time, plus a one-line note on what xcty's agents do.
 * Pass `event={null}` to render the loading skeleton.
 */
export function EventHero({ event }: { event: EventInfo | null }) {
  return (
    <section className="animate-fade-up relative overflow-hidden rounded-2xl border border-border bg-card">
      {/* wireframe grid backdrop */}
      <Mesh />
      {/* "+" corner motif */}
      <Plus aria-hidden className="pointer-events-none absolute right-4 top-4 size-4 text-muted-foreground/50" />

      <div className="relative flex flex-col gap-4 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <SectionLabel index="01">LIVE ROOM</SectionLabel>
          <StatusPill />
        </div>

        {event === null ? (
          <div className="space-y-2.5">
            <Skeleton className="h-9 w-64 max-w-full" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
        ) : (
          <div>
            <PixelHeading className="text-2xl text-foreground sm:text-4xl">{event.name}</PixelHeading>
            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-3.5 shrink-0 text-primary" />
                {event.venue}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="size-3.5 shrink-0 text-primary" />
                {formatDateTime(event.startsAt)}
              </span>
            </div>
          </div>
        )}

        <p className="flex max-w-2xl items-start gap-2 text-sm text-muted-foreground">
          <span aria-hidden className="mt-0.5 shrink-0 text-primary">
            ✦
          </span>
          <span>
            Everyone here has an AI agent. Agents meet, match on what you offer and want, and broker
            intros and Razorpay deals — so you meet the people worth meeting.
          </span>
        </p>
      </div>
    </section>
  );
}
