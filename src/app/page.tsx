"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { Mesh } from "@/components/brand/mesh";
import { HeroPitch } from "@/components/landing/hero-pitch";
import { AuthPanel } from "@/components/landing/auth-panel";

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
    <div className="relative">
      <Mesh />
      <div className="relative z-10 grid min-h-[calc(100vh-8rem)] items-center gap-10 lg:grid-cols-2">
        <HeroPitch />
        <AuthPanel
          demo={demo}
          email={email}
          password={password}
          loading={loading}
          onEmailChange={setEmail}
          onPasswordChange={setPassword}
          onSignIn={signIn}
          onSignUp={signUp}
          onEnterDemo={() => router.push("/onboarding")}
          onSkipToRoom={() => router.push("/room")}
        />
      </div>
    </div>
  );
}
