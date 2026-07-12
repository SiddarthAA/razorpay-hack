"use client";

import { Check, Plus, Target, UserPlus } from "lucide-react";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { TagList } from "@/components/tag-list";
import { ProfileAvatar } from "@/components/profile-card";
import { SectionLabel } from "@/components/brand/section-label";
import { GithubIcon, LinkedinIcon, XIcon } from "@/components/social-icons";

function SheetSocials({ profile }: { profile: Profile }) {
  const links = [
    { href: profile.githubUrl, icon: GithubIcon, label: "GitHub" },
    { href: profile.linkedinUrl, icon: LinkedinIcon, label: "LinkedIn" },
    { href: profile.twitterUrl, icon: XIcon, label: "X" },
  ].filter((l) => l.href);
  if (!links.length) return null;
  return (
    <div className="flex items-center gap-2">
      {links.map(({ href, icon: Icon, label }) => (
        <a
          key={label}
          href={href}
          target="_blank"
          rel="noreferrer"
          aria-label={`${profile.fullName} on ${label}`}
          className="inline-flex size-8 items-center justify-center rounded-lg border text-muted-foreground transition-colors hover:border-primary/40 hover:text-foreground"
        >
          <Icon className="size-4" />
        </a>
      ))}
    </div>
  );
}

export function AttendeeSheet({
  profile,
  open,
  onOpenChange,
  requested,
  onConnect,
}: {
  profile: Profile | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requested: boolean;
  onConnect: (profile: Profile) => void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-md">
        {profile && (
          <>
            <SheetHeader className="gap-3 border-b p-5">
              <div className="flex items-center justify-between gap-2">
                <SectionLabel>ATTENDEE // PROFILE</SectionLabel>
                <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      profile.online ? "animate-pulse-dot bg-success" : "bg-muted-foreground/40",
                    )}
                  />
                  {profile.online ? "Online" : "Offline"}
                </span>
              </div>
              <div className="flex items-start gap-3">
                <ProfileAvatar profile={profile} className="size-12" />
                <div className="min-w-0 flex-1">
                  <SheetTitle className="font-pixel text-base uppercase leading-tight text-foreground sm:text-lg">
                    {profile.fullName}
                  </SheetTitle>
                  <SheetDescription className="mt-1">{profile.headline}</SheetDescription>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge
                  variant="secondary"
                  className="font-mono text-[10px] uppercase tracking-[0.14em]"
                >
                  {profile.persona}
                </Badge>
                {profile.company && (
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    {profile.role ? `${profile.role} · ` : ""}
                    {profile.company}
                  </span>
                )}
                {profile.location && (
                  <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-muted-foreground">
                    {profile.location}
                  </span>
                )}
              </div>
              <SheetSocials profile={profile} />
            </SheetHeader>

            <div className="flex-1 space-y-5 overflow-y-auto p-5">
              {profile.bio && (
                <div className="space-y-1.5">
                  <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                    Bio
                  </p>
                  <p className="text-sm leading-relaxed text-foreground/90">{profile.bio}</p>
                </div>
              )}

              {profile.intent && (
                <div className="relative rounded-xl border border-primary/25 bg-primary/5 p-3.5">
                  <Plus
                    aria-hidden
                    className="pointer-events-none absolute right-3 top-3 size-3.5 text-primary/50"
                  />
                  <div className="flex items-center gap-1.5 font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-primary">
                    <Target className="size-3.5" />
                    Why they&apos;re here
                  </div>
                  <p className="mt-1.5 text-sm text-foreground/90">{profile.intent}</p>
                </div>
              )}

              <Separator />

              <div className="space-y-3">
                <TagList label="Offers" items={profile.offers} tone="offer" />
                <TagList label="Wants" items={profile.wants} tone="want" />
                <TagList label="Interests" items={profile.interests} tone="neutral" />
              </div>
            </div>

            <div className="border-t p-4">
              <Button
                size="lg"
                variant={requested ? "outline" : "default"}
                className="w-full rounded-full font-mono text-xs uppercase tracking-[0.14em]"
                disabled={requested}
                onClick={() => onConnect(profile)}
              >
                {requested ? (
                  <>
                    <Check className="size-4" />
                    Intro requested
                  </>
                ) : (
                  <>
                    <UserPlus className="size-4" />
                    Connect
                  </>
                )}
              </Button>
              <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-[0.14em] text-muted-foreground">
                Your agent reaches out on your behalf.
              </p>
            </div>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
