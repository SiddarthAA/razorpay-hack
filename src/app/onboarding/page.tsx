"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Mesh } from "@/components/brand/mesh";
import { PixelHeading } from "@/components/brand/pixel-heading";
import { SectionLabel } from "@/components/brand/section-label";
import { StatusPill } from "@/components/brand/status-pill";
import { StepProgress } from "@/components/onboarding/step-progress";
import { ConnectAccounts } from "@/components/onboarding/connect-accounts";
import { AgentChat } from "@/components/onboarding/agent-chat";
import { ReviewProfile } from "@/components/onboarding/review-profile";
import {
  buildProfile,
  emptyWizardData,
  type WizardData,
} from "@/components/onboarding/types";

const STEP_META = [
  {
    label: "Connect.accounts",
    title: "Connect your accounts",
    subtitle: "Let your agent import your details so it can represent you accurately. Totally optional.",
  },
  {
    label: "Agent.interview",
    title: "Chat with your agent",
    subtitle: "Answer a few quick questions — your agent is getting to know you.",
  },
  {
    label: "Profile.review",
    title: "Review your profile",
    subtitle: "Here's how you'll show up in the room. Ready when you are.",
  },
];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [data, setData] = useState<WizardData>(emptyWizardData);

  const meta = STEP_META[step - 1];

  function update(patch: Partial<WizardData>) {
    setData((d) => ({ ...d, ...patch }));
  }

  async function finish() {
    setSubmitting(true);
    const profile = buildProfile(data);
    try {
      const joinRes = await fetch("/api/events/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: data.eventCode }),
      });
      if (!joinRes.ok) {
        const j = await joinRes.json().catch(() => ({}));
        throw new Error(j.error || "Invalid event code");
      }
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: profile.fullName,
          headline: profile.headline,
          bio: profile.bio,
          intent: profile.intent,
          persona: profile.persona,
          offers: profile.offers,
          wants: profile.wants,
          interests: profile.interests,
          githubUrl: profile.githubUrl,
          linkedinUrl: profile.linkedinUrl,
          twitterUrl: profile.twitterUrl,
        }),
      });
      if (!res.ok) throw new Error("Request failed");
      toast.success("You're in! Welcome to the room.");
      router.push("/room");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Couldn't save your profile. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="relative mx-auto max-w-2xl animate-fade-up">
      <Mesh className="opacity-60" />

      <div className="relative rounded-2xl border border-border bg-card/60 p-5 backdrop-blur-sm sm:p-6">
        {/* console chrome */}
        <div className="mb-6 flex items-center justify-between">
          <StatusPill label="SYS.ONLINE // AGENT.INIT" />
          <Plus className="size-4 text-primary/60" aria-hidden />
        </div>

        {/* step header */}
        <header className="text-center">
          <SectionLabel index={String(step).padStart(2, "0")}>{meta.label}</SectionLabel>
          <PixelHeading className="mt-3 text-2xl text-foreground sm:text-3xl">{meta.title}</PixelHeading>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
            <span className="mr-1 text-primary" aria-hidden>
              ✦
            </span>
            {meta.subtitle}
          </p>
        </header>

        <div className="mt-6">
          <StepProgress current={step} total={3} />
        </div>

        <div className="mt-6">
          {step === 1 && (
            <ConnectAccounts
              data={data}
              onConnect={(key, handle) => update({ [key]: handle } as Partial<WizardData>)}
              onNext={() => setStep(2)}
            />
          )}
          {step === 2 && (
            <AgentChat
              data={data}
              onAnswer={(field, value) => update({ [field]: value } as Partial<WizardData>)}
              onNext={() => setStep(3)}
              onBack={() => setStep(1)}
            />
          )}
          {step === 3 && (
            <ReviewProfile
              data={data}
              submitting={submitting}
              onBack={() => setStep(2)}
              onFinish={finish}
            />
          )}
        </div>
      </div>
    </div>
  );
}
