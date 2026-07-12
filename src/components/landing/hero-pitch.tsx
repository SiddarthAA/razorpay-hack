import Link from "next/link";
import { Bot, Handshake, Users } from "lucide-react";
import { PixelHeading } from "@/components/brand/pixel-heading";
import { SectionLabel } from "@/components/brand/section-label";
import { StatusPill } from "@/components/brand/status-pill";

const FEATURES = [
  { icon: Users, title: "The room, mapped", body: "See everyone at the event — who they are, what they offer, what they want." },
  { icon: Bot, title: "Agents that network for you", body: "Your agent meets other agents and surfaces the connections worth your time." },
  { icon: Handshake, title: "From intro to deal", body: "Approve a match, connect, and close it with a Razorpay link — in one place." },
];

// LEFT column of the landing hero: brand mark, giant pixel headline, subcopy,
// and the three-feature operator readout. Purely presentational.
export function HeroPitch() {
  return (
    <section className="animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link href="/" className="inline-flex items-center gap-2 font-pixel text-xl uppercase tracking-tight">
          <span className="text-primary" aria-hidden>
            ✦
          </span>{" "}
          xcty
        </Link>
        <StatusPill label="SYS.ONLINE // ROOM.READY" />
      </div>

      <SectionLabel index="00" className="mt-10">
        Access
      </SectionLabel>
      <PixelHeading as="h1" className="mt-3 text-4xl sm:text-6xl lg:text-7xl">
        Know who
        <br />
        <span className="text-primary">to meet.</span>
      </PixelHeading>
      <p className="mt-5 max-w-xl text-muted-foreground">
        At big events you can&apos;t talk to everyone. xcty gives every attendee an AI agent that meets
        the others, finds high-value matches, and brokers the intro — and the deal.
      </p>

      <div className="mt-10 border-t border-border">
        {FEATURES.map(({ icon: Icon, title, body }, i) => (
          <div key={title} className="flex items-start gap-4 border-b border-border py-4">
            <span className="mt-0.5 font-mono text-[11px] uppercase tracking-[0.18em] text-primary">
              {`0${i + 1}`}
            </span>
            <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
            <div className="min-w-0">
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-foreground">{title}</p>
              <p className="mt-1 text-sm text-muted-foreground">{body}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
