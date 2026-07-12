import Link from "next/link";
import { LayoutDashboard, Bot } from "lucide-react";
import { Checkout } from "@/components/checkout";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { PRODUCTS } from "@/lib/data";

export default function StorePage() {
  return (
    <div className="animate-fade-up">
      <section className="mb-8">
        <div className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-xs text-muted-foreground">
          <span className="size-1.5 rounded-full bg-success animate-pulse-dot" />
          Powered by Razorpay
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-balance sm:text-4xl">
          Checkout, analytics, and an AI copilot — in one place.
        </h1>
        <p className="mt-3 max-w-2xl text-muted-foreground">
          Pick a plan to run a Razorpay checkout, watch it land live on the{" "}
          <Link href="/dashboard" className="text-primary hover:underline">revenue dashboard</Link>, or ask{" "}
          <Link href="/agent" className="text-primary hover:underline">Hermes</Link>, the payments copilot.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href="/dashboard" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            <LayoutDashboard className="size-4 text-primary" /> Dashboard
          </Link>
          <Link href="/agent" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
            <Bot className="size-4 text-primary" /> AI Agent
          </Link>
        </div>
      </section>

      <Checkout products={PRODUCTS} />
    </div>
  );
}
