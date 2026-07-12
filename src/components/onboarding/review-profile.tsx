"use client";

import { ArrowLeft, Check, Loader2, Sparkles } from "lucide-react";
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
        <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
        <span>Your agent put this together from your answers. This is how you&apos;ll show up in the room.</span>
      </div>

      <ProfileCard profile={profile} />

      {profile.intent && (
        <div className="rounded-xl border bg-card p-4">
          <p className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
            Why you&apos;re here
          </p>
          <p className="mt-1 text-sm">{profile.intent}</p>
        </div>
      )}

      <div className="flex items-center justify-between gap-3">
        <Button variant="ghost" className="text-muted-foreground" onClick={onBack} disabled={submitting}>
          <ArrowLeft /> Back
        </Button>
        <Button onClick={onFinish} disabled={submitting}>
          {submitting ? <Loader2 className="animate-spin" /> : <Check />}
          {submitting ? "Entering the room…" : "Finish & enter the room"}
        </Button>
      </div>
    </div>
  );
}
