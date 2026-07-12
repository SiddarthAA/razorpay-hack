import { CalendarClock, MapPin, Sparkles } from "lucide-react";
import type { EventInfo } from "@/lib/types";
import { formatDateTime } from "@/lib/format";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Compact hero for the Event Overview ("the room"). Shows the event name,
 * venue and start time, plus a one-line note on what Razor's agents do.
 * Pass `event={null}` to render the loading skeleton.
 */
export function EventHero({ event }: { event: EventInfo | null }) {
  return (
    <section className="animate-fade-up relative overflow-hidden rounded-2xl bg-card ring-1 ring-foreground/10">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-20 -right-16 size-56 rounded-full bg-primary/10 blur-3xl"
      />
      <div className="relative flex flex-col gap-4 p-5 sm:p-6">
        <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
          <span className="relative flex size-1.5">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/70" />
            <span className="relative inline-flex size-1.5 rounded-full bg-primary" />
          </span>
          Live now
        </span>

        {event === null ? (
          <div className="space-y-2.5">
            <Skeleton className="h-8 w-64 max-w-full" />
            <Skeleton className="h-4 w-80 max-w-full" />
          </div>
        ) : (
          <div>
            <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{event.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="size-4 shrink-0" />
                {event.venue}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="size-4 shrink-0" />
                {formatDateTime(event.startsAt)}
              </span>
            </div>
          </div>
        )}

        <p className="flex max-w-2xl items-start gap-2 text-sm text-muted-foreground">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>
            Everyone here has an AI agent. Agents meet, match on what you offer and want, and broker
            intros and Razorpay deals — so you meet the people worth meeting.
          </span>
        </p>
      </div>
    </section>
  );
}
