"use client";

import { ArrowLeft, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ProfileCard } from "@/components/profile-card";
import { buildProfile, type WizardData } from "./types";

export function ReviewProfile({
  data,
  submitting,
  onBack,
  onFinish,
}: {
  data: WizardData;
  submitting: boolean;
  onBack: () => void;
  onFinish: () => void;
}) {
  const profile = buildProfile(data);

  return (
    <div className="space-y-5">
      <div className="flex items-start gap-2 rounded-xl border border-primary/25 bg-primary/5 p-3 text-sm text-muted-foreground">
        <span className="mt-0.5 shrink-0 text-primary" aria-hidden>
          ✦
        </span>
        <span>Your agent put this together from your answers. This is how you&apos;ll show up in the room.</span>
      </div>

      <div>
        <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
          // Profile preview
        </p>
        <ProfileCard profile={profile} />
      </div>

      {profile.intent && (
        <div className="rounded-xl border bg-secondary/30 p-4">
          <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
            Why you&apos;re here
          </p>
          <p className="mt-1.5 text-sm">{profile.intent}</p>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          className="rounded-full font-mono text-xs uppercase tracking-[0.14em] text-muted-foreground"
          onClick={onBack}
          disabled={submitting}
        >
          <ArrowLeft /> Back
        </Button>
        <Button className="rounded-full" onClick={onFinish} disabled={submitting}>
          {submitting ? <Loader2 className="animate-spin" /> : <Check />}
          {submitting ? "Entering the room…" : "Finish & enter the room"}
        </Button>
      </div>
    </div>
  );
}
