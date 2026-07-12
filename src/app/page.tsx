"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, Bot, Handshake, Loader2, Sparkles, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const FEATURES = [
  { icon: Users, title: "The room, mapped", body: "See everyone at the event — who they are, what they offer, what they want." },
  { icon: Bot, title: "Agents that network for you", body: "Your agent meets other agents and surfaces the connections worth your time." },
  { icon: Handshake, title: "From intro to deal", body: "Approve a match, connect, and close it with a Razorpay link — in one place." },
];

function nextParam() {
  if (typeof window === "undefined") return "/room";
  return new URLSearchParams(window.location.search).get("next") || "/room";
}

export default function LandingPage() {
  const router = useRouter();
  const supabase = createClient();
  const demo = supabase === null;

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function signIn() {
    if (!supabase) return;
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);
    if (error) return toast.error(error.message);
    toast.success("Welcome back");
    router.push(nextParam());
  }

  async function signUp() {
    if (!supabase) return;
    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback?next=/onboarding` },
    });
    setLoading(false);
    if (error) return toast.error(error.message);
    if (data.session) {
      toast.success("Account created");
      router.push("/onboarding");
    } else {
      toast.success("Check your email to confirm your account");
    }
  }

  return (
    <div className="grid min-h-[calc(100vh-8rem)] items-center gap-10 lg:grid-cols-2">
      {/* Pitch */}
      <section className="animate-fade-up">
        <Link href="/" className="inline-flex items-center gap-2 font-semibold tracking-tight">
          <span className="grid size-8 place-items-center rounded-lg bg-primary text-sm font-bold text-primary-foreground shadow-lg shadow-primary/20">
            R
          </span>
          <span className="text-lg">Razor</span>
        </Link>
        <div className="mt-6 inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground">
          <Sparkles className="size-3.5 text-primary" /> AI matchmaker for tech events
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl lg:text-5xl">
          Meet the people worth meeting.
        </h1>
        <p className="mt-4 max-w-xl text-muted-foreground">
          At big events you can&apos;t talk to everyone. Razor gives every attendee an AI agent that meets
          the others, finds high-value matches, and brokers the intro — and the deal.
        </p>
        <ul className="mt-8 space-y-4">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <li key={title} className="flex gap-3">
              <div className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                <Icon className="size-5" />
              </div>
              <div>
                <p className="font-medium">{title}</p>
                <p className="text-sm text-muted-foreground">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Auth */}
      <section className="animate-fade-up">
        <Card className="mx-auto w-full max-w-md">
          {demo ? (
            <>
              <CardHeader>
                <CardTitle>Explore the demo</CardTitle>
                <CardDescription>
                  Supabase isn&apos;t connected yet, so login is off. Jump straight into the experience —
                  add Supabase keys to enable real accounts.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button className="w-full" onClick={() => router.push("/onboarding")}>
                  Enter the demo <ArrowRight className="size-4" />
                </Button>
                <Button variant="outline" className="w-full" onClick={() => router.push("/room")}>
                  Skip to the room
                </Button>
              </CardContent>
            </>
          ) : (
            <>
              <CardHeader>
                <CardTitle>Join the event</CardTitle>
                <CardDescription>Sign in or create an account to enter the room.</CardDescription>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="signin">
                  <TabsList className="w-full">
                    <TabsTrigger value="signin">Sign in</TabsTrigger>
                    <TabsTrigger value="signup">Sign up</TabsTrigger>
                  </TabsList>
                  <div className="mt-4 space-y-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="email">Email</Label>
                      <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="password">Password</Label>
                      <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" />
                    </div>
                  </div>
                  <TabsContent value="signin" className="mt-4">
                    <Button className="w-full" onClick={signIn} disabled={loading || !email || !password}>
                      {loading ? <Loader2 className="size-4 animate-spin" /> : null} Sign in
                    </Button>
                  </TabsContent>
                  <TabsContent value="signup" className="mt-4">
                    <Button className="w-full" onClick={signUp} disabled={loading || !email || !password}>
                      {loading ? <Loader2 className="size-4 animate-spin" /> : null} Create account
                    </Button>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </>
          )}
        </Card>
      </section>
    </div>
  );
}
