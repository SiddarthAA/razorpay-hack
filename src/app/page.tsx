"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { usernameToEmail } from "@/lib/username";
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

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  async function signIn() {
    if (!supabase) return;
    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: usernameToEmail(username),
      password,
    });
    setLoading(false);
    if (error) {
      return toast.error(/invalid/i.test(error.message) ? "Wrong username or password" : error.message);
    }
    toast.success("Welcome back");
    router.push(nextParam());
  }

  async function signUp() {
    if (!supabase) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Signup failed");
      // establish the browser session
      const { error } = await supabase.auth.signInWithPassword({ email: data.email, password });
      if (error) throw new Error(error.message);
      toast.success("Account created — welcome to xcty");
      router.push("/onboarding");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Signup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative">
      <Mesh className="opacity-60" />
      <div className="relative z-10 grid min-h-[calc(100vh-9rem)] items-center gap-10 lg:grid-cols-2">
        <HeroPitch />
        <AuthPanel
          demo={demo}
          username={username}
          password={password}
          loading={loading}
          onUsernameChange={setUsername}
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
