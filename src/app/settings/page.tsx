"use client";

import { useEffect, useState, type ComponentType } from "react";
import { Check, ExternalLink, IndianRupee, Loader2, Plus } from "lucide-react";
import { toast } from "sonner";

import type { Profile, Settings } from "@/lib/types";
import { PageHeader } from "@/components/page-header";
import { SectionLabel } from "@/components/brand/section-label";
import { StatusPill } from "@/components/brand/status-pill";
import { ProfileAvatar } from "@/components/profile-card";
import { GithubIcon, LinkedinIcon, XIcon } from "@/components/social-icons";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Field, SettingRow, Textarea } from "@/components/settings/field";
import { Toggle } from "@/components/settings/toggle";

type ProfileForm = {
  fullName: string;
  headline: string;
  company: string;
  role: string;
  location: string;
  bio: string;
  intent: string;
  offers: string;
  wants: string;
  interests: string;
};

const TEXT_FIELDS: { key: keyof ProfileForm; label: string; placeholder: string }[] = [
  { key: "company", label: "Company", placeholder: "Where you work" },
  { key: "role", label: "Role", placeholder: "Your title" },
  { key: "location", label: "Location", placeholder: "City" },
];

const SOCIAL_ACCOUNTS: {
  key: "githubUrl" | "linkedinUrl" | "twitterUrl";
  label: string;
  Icon: ComponentType<{ className?: string }>;
}[] = [
  { key: "githubUrl", label: "GitHub", Icon: GithubIcon },
  { key: "linkedinUrl", label: "LinkedIn", Icon: LinkedinIcon },
  { key: "twitterUrl", label: "X", Icon: XIcon },
];

function splitCsv(v: string): string[] {
  return v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}

function sameArray(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function rupeesToPaise(v: string): number {
  return Math.max(0, Math.round((Number(v) || 0) * 100));
}

function handleFromUrl(url: string): string {
  try {
    const u = new URL(url);
    const seg = u.pathname.split("/").filter(Boolean).pop();
    return seg ? `@${seg}` : u.hostname;
  } catch {
    return url;
  }
}

function toForm(p: Profile): ProfileForm {
  return {
    fullName: p.fullName,
    headline: p.headline,
    company: p.company ?? "",
    role: p.role ?? "",
    location: p.location ?? "",
    bio: p.bio,
    intent: p.intent,
    offers: p.offers.join(", "),
    wants: p.wants.join(", "),
    interests: p.interests.join(", "),
  };
}

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);

  // Profile form
  const [form, setForm] = useState<ProfileForm | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  // Payments
  const [autoApprove, setAutoApprove] = useState(false);
  const [autoLimit, setAutoLimit] = useState("");
  const [spendLimit, setSpendLimit] = useState("");
  const [savingPayments, setSavingPayments] = useState(false);

  // Privacy
  const [discoverable, setDiscoverable] = useState(true);
  const [savingDiscoverable, setSavingDiscoverable] = useState(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await fetch("/api/me");
        if (!res.ok) throw new Error("failed");
        const data: { profile: Profile; settings: Settings } = await res.json();
        if (!active) return;
        setProfile(data.profile);
        setForm(toForm(data.profile));
        setAutoApprove(data.settings.autoApprove);
        setAutoLimit(String(data.settings.autoApproveLimitPaise / 100));
        setSpendLimit(String(data.settings.spendLimitPaise / 100));
        setDiscoverable(data.settings.discoverable);
      } catch {
        toast.error("Couldn't load your settings");
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const setField = (key: keyof ProfileForm) => (value: string) =>
    setForm((f) => (f ? { ...f, [key]: value } : f));

  function buildProfilePatch(): Partial<Profile> {
    const patch: Record<string, unknown> = {};
    if (!profile || !form) return patch;
    const scalars: (keyof ProfileForm)[] = [
      "fullName",
      "headline",
      "company",
      "role",
      "location",
      "bio",
      "intent",
    ];
    for (const k of scalars) {
      const current = (profile[k as keyof Profile] as string | undefined) ?? "";
      if (form[k] !== current) patch[k] = form[k];
    }
    const offers = splitCsv(form.offers);
    if (!sameArray(offers, profile.offers)) patch.offers = offers;
    const wants = splitCsv(form.wants);
    if (!sameArray(wants, profile.wants)) patch.wants = wants;
    const interests = splitCsv(form.interests);
    if (!sameArray(interests, profile.interests)) patch.interests = interests;
    return patch;
  }

  async function saveProfile() {
    if (!form) return;
    const patch = buildProfilePatch();
    if (Object.keys(patch).length === 0) {
      toast("No changes to save");
      return;
    }
    setSavingProfile(true);
    try {
      const res = await fetch("/api/me", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      if (!res.ok) throw new Error("failed");
      const { profile: updated }: { profile: Profile } = await res.json();
      setProfile(updated);
      setForm(toForm(updated));
      toast.success("Profile saved");
    } catch {
      toast.error("Couldn't save your profile");
    } finally {
      setSavingProfile(false);
    }
  }

  async function savePayments() {
    setSavingPayments(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          autoApprove,
          autoApproveLimitPaise: rupeesToPaise(autoLimit),
          spendLimitPaise: rupeesToPaise(spendLimit),
        }),
      });
      if (!res.ok) throw new Error("failed");
      const { settings }: { settings: Settings } = await res.json();
      setAutoApprove(settings.autoApprove);
      setAutoLimit(String(settings.autoApproveLimitPaise / 100));
      setSpendLimit(String(settings.spendLimitPaise / 100));
      toast.success("Payment settings saved");
    } catch {
      toast.error("Couldn't save payment settings");
    } finally {
      setSavingPayments(false);
    }
  }

  async function onDiscoverableChange(next: boolean) {
    setDiscoverable(next);
    setSavingDiscoverable(true);
    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ discoverable: next }),
      });
      if (!res.ok) throw new Error("failed");
      const { settings }: { settings: Settings } = await res.json();
      setDiscoverable(settings.discoverable);
      toast.success(
        settings.discoverable
          ? "You're now discoverable in the room"
          : "You're now hidden from the room"
      );
    } catch {
      setDiscoverable(!next);
      toast.error("Couldn't update your visibility");
    } finally {
      setSavingDiscoverable(false);
    }
  }

  if (loading || !form || !profile) {
    return (
      <div className="animate-fade-up mx-auto max-w-3xl">
        <PageHeader
          index="00"
          label="Control panel"
          title="Settings"
          subtitle="Profile, payments, and privacy"
        />
        <SettingsSkeleton />
      </div>
    );
  }

  const previewProfile: Profile = {
    ...profile,
    fullName: form.fullName || profile.fullName,
    headline: form.headline,
  };

  return (
    <div className="animate-fade-up mx-auto max-w-3xl space-y-6">
      <PageHeader
        index="00"
        label="Control panel"
        title="Settings"
        subtitle="Profile, payments, and privacy"
        action={<StatusPill label="SYS.ONLINE // CONFIG" />}
      />

      {/* PROFILE */}
      <Card className="relative">
        <Plus
          aria-hidden
          className="pointer-events-none absolute right-3 top-3 size-4 text-primary/40"
        />
        <CardHeader>
          <SectionLabel index="01">Profile</SectionLabel>
          <CardDescription>
            How your agent introduces you to the room.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Live preview */}
          <div className="rounded-xl border bg-secondary/40 p-3">
            <p className="mb-2 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
              <span className="text-primary">✦</span> Live preview
            </p>
            <div className="flex items-center gap-3">
              <ProfileAvatar profile={previewProfile} />
              <div className="min-w-0">
                <p className="truncate font-semibold">
                  {form.fullName || "Your name"}
                </p>
                <p className="truncate text-sm text-muted-foreground">
                  {form.headline || "Add a one-line headline"}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <Field label="Full name" htmlFor="fullName">
              <Input
                id="fullName"
                value={form.fullName}
                onChange={(e) => setField("fullName")(e.target.value)}
                placeholder="Your name"
              />
            </Field>
            <Field label="Headline" htmlFor="headline">
              <Input
                id="headline"
                value={form.headline}
                onChange={(e) => setField("headline")(e.target.value)}
                placeholder="One-line intro"
              />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              {TEXT_FIELDS.map(({ key, label, placeholder }) => (
                <Field key={key} label={label} htmlFor={key}>
                  <Input
                    id={key}
                    value={form[key]}
                    onChange={(e) => setField(key)(e.target.value)}
                    placeholder={placeholder}
                  />
                </Field>
              ))}
            </div>
            <Field label="Bio" htmlFor="bio">
              <Textarea
                id="bio"
                value={form.bio}
                onChange={(e) => setField("bio")(e.target.value)}
                placeholder="A short intro about you"
              />
            </Field>
            <Field
              label="Intent"
              htmlFor="intent"
              hint="Why you're at the event — your agent uses this to find matches."
            >
              <Textarea
                id="intent"
                value={form.intent}
                onChange={(e) => setField("intent")(e.target.value)}
                placeholder="What would make this event a win?"
              />
            </Field>
            <Field
              label="Offers"
              htmlFor="offers"
              hint="Comma separated — what you can provide."
            >
              <Input
                id="offers"
                value={form.offers}
                onChange={(e) => setField("offers")(e.target.value)}
                placeholder="e.g. Next.js builds, payments integration"
              />
            </Field>
            <Field
              label="Wants"
              htmlFor="wants"
              hint="Comma separated — what you're looking for."
            >
              <Input
                id="wants"
                value={form.wants}
                onChange={(e) => setField("wants")(e.target.value)}
                placeholder="e.g. design partner, early users"
              />
            </Field>
            <Field
              label="Interests"
              htmlFor="interests"
              hint="Comma separated — topics you care about."
            >
              <Input
                id="interests"
                value={form.interests}
                onChange={(e) => setField("interests")(e.target.value)}
                placeholder="e.g. agents, fintech, devtools"
              />
            </Field>
          </div>

          <div className="flex justify-end">
            <Button
              onClick={saveProfile}
              disabled={savingProfile}
              className="rounded-full px-5"
            >
              {savingProfile ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Check />
              )}
              Save profile
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* PAYMENTS */}
      <Card className="relative">
        <Plus
          aria-hidden
          className="pointer-events-none absolute right-3 top-3 size-4 text-primary/40"
        />
        <CardHeader>
          <SectionLabel index="02">Payments</SectionLabel>
          <CardDescription>
            Let your agent close Razorpay deals within your limits.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <SettingRow
            title="Auto-approve payments"
            description="Approve deals automatically when they're under your limit."
            control={
              <Toggle
                checked={autoApprove}
                onCheckedChange={setAutoApprove}
                aria-label="Auto-approve payments"
              />
            }
          />
          <Separator />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              label="Auto-approve limit"
              htmlFor="autoLimit"
              hint="Max value your agent can approve on its own."
            >
              <RupeeInput
                id="autoLimit"
                value={autoLimit}
                onChange={setAutoLimit}
              />
            </Field>
            <Field
              label="Monthly spend limit"
              htmlFor="spendLimit"
              hint="Total your agent can spend this month."
            >
              <RupeeInput
                id="spendLimit"
                value={spendLimit}
                onChange={setSpendLimit}
              />
            </Field>
          </div>
          <div className="flex justify-end">
            <Button
              onClick={savePayments}
              disabled={savingPayments}
              className="rounded-full px-5"
            >
              {savingPayments ? (
                <Loader2 className="animate-spin" />
              ) : (
                <Check />
              )}
              Save
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* PRIVACY */}
      <Card className="relative">
        <Plus
          aria-hidden
          className="pointer-events-none absolute right-3 top-3 size-4 text-primary/40"
        />
        <CardHeader>
          <SectionLabel index="03">Privacy</SectionLabel>
          <CardDescription>Control who your agent can meet.</CardDescription>
        </CardHeader>
        <CardContent>
          <SettingRow
            title="Discoverable in the room"
            description="Let other attendees' agents find and match with you."
            control={
              <Toggle
                checked={discoverable}
                onCheckedChange={onDiscoverableChange}
                disabled={savingDiscoverable}
                aria-label="Discoverable in the room"
              />
            }
          />
        </CardContent>
      </Card>

      {/* CONNECTED ACCOUNTS */}
      <Card className="relative">
        <Plus
          aria-hidden
          className="pointer-events-none absolute right-3 top-3 size-4 text-primary/40"
        />
        <CardHeader>
          <SectionLabel index="04">Connected</SectionLabel>
          <CardDescription>
            Link your socials so matches can verify who you are.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          {SOCIAL_ACCOUNTS.map(({ key, label, Icon }, i) => {
            const url = profile[key];
            return (
              <div key={key}>
                {i > 0 && <Separator className="mb-2" />}
                <div className="flex items-center gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary/40 text-foreground">
                    <Icon className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-mono text-xs uppercase tracking-[0.14em] text-foreground">
                      {label}
                    </p>
                    {url ? (
                      <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-success">
                        <span className="size-1.5 rounded-full bg-success" />
                        Connected · {handleFromUrl(url)}
                      </p>
                    ) : (
                      <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                        <span className="size-1.5 rounded-full bg-muted-foreground/50" />
                        Not connected
                      </p>
                    )}
                  </div>
                  {url ? (
                    <a
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Open your ${label} profile`}
                      className="text-muted-foreground transition-colors hover:text-primary"
                    >
                      <ExternalLink className="size-4" />
                    </a>
                  ) : (
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-full"
                      onClick={() =>
                        toast("Coming soon — OAuth lands next")
                      }
                    >
                      Connect
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}

function RupeeInput({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="relative">
      <IndianRupee className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
      <Input
        id={id}
        type="number"
        min={0}
        inputMode="numeric"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="pl-7 pr-12 font-mono"
        placeholder="0"
      />
      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
        INR
      </span>
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div className="space-y-6">
      {[0, 1, 2].map((i) => (
        <Card key={i}>
          <CardHeader>
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-56" />
          </CardHeader>
          <CardContent className="space-y-4">
            <Skeleton className="h-14 w-full rounded-xl" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
            <div className="flex justify-end">
              <Skeleton className="h-8 w-28" />
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
