"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";
import { toast } from "sonner";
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
    title: "Connect your accounts",
    subtitle: "Let your agent import your details so it can represent you accurately. Totally optional.",
  },
  {
    title: "Chat with your agent",
    subtitle: "Answer a few quick questions — your agent is getting to know you.",
  },
  {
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
    <div className="mx-auto max-w-2xl animate-fade-up">
      <div className="mb-6 flex flex-col items-center text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
          <Sparkles className="size-3.5" /> Razor onboarding
        </span>
        <h1 className="mt-3 text-2xl font-bold tracking-tight sm:text-3xl">{meta.title}</h1>
        <p className="mt-1.5 max-w-md text-sm text-muted-foreground">{meta.subtitle}</p>
      </div>

      <StepProgress current={step} total={3} />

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
  );
}
