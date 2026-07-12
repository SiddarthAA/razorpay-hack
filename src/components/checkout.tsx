"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Check, Loader2, CreditCard, ArrowRight, Sparkles } from "lucide-react";
import type { Product, Transaction } from "@/lib/types";
import { formatINR } from "@/lib/format";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";

/* eslint-disable @typescript-eslint/no-explicit-any */
declare global {
  interface Window {
    Razorpay?: any;
  }
}

const RZP_SRC = "https://checkout.razorpay.com/v1/checkout.js";

function loadRazorpay(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const s = document.createElement("script");
    s.src = RZP_SRC;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.body.appendChild(s);
  });
}

export function Checkout({ products }: { products: Product[] }) {
  const [busyId, setBusyId] = useState<string | null>(null);
  const [success, setSuccess] = useState<Transaction | null>(null);
  const [mode, setMode] = useState<"live" | "simulate" | null>(null);

  useEffect(() => {
    fetch("/api/mode")
      .then((r) => r.json())
      .then((d) => setMode(d.razorpay))
      .catch(() => {});
  }, []);

  async function buy(product: Product) {
    setBusyId(product.id);
    try {
      const orderRes = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id }),
      });
      const order = await orderRes.json();
      if (!orderRes.ok) throw new Error(order.error || "Order failed");

      if (order.simulated) {
        const v = await confirm({ simulated: true, productId: product.id, method: "upi" });
        finish(v);
        return;
      }

      const ok = await loadRazorpay();
      if (!ok) throw new Error("Could not load Razorpay checkout");

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "Razor",
        description: product.name,
        order_id: order.orderId,
        theme: { color: "#3b82f6" },
        handler: async (resp: any) => {
          const v = await confirm({ ...resp, productId: product.id, method: "card" });
          finish(v);
        },
        modal: { ondismiss: () => setBusyId(null) },
      });
      rzp.on("payment.failed", (r: any) => {
        toast.error(r?.error?.description || "Payment failed");
        setBusyId(null);
      });
      rzp.open();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Something went wrong");
      setBusyId(null);
    }
  }

  async function confirm(body: Record<string, unknown>) {
    const vr = await fetch("/api/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const v = await vr.json();
    if (!vr.ok || !v.ok) throw new Error(v.error || "Verification failed");
    return v.transaction as Transaction;
  }

  function finish(txn: Transaction) {
    setSuccess(txn);
    setBusyId(null);
    toast.success("Payment successful", { description: `${formatINR(txn.amount)} · ${txn.description}` });
  }

  if (success) {
    return (
      <Card className="mx-auto max-w-md animate-fade-up text-center">
        <CardHeader>
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-success/15">
            <Check className="size-7 text-success" />
          </div>
          <CardTitle className="mt-2 text-xl">Payment successful</CardTitle>
          <CardDescription>
            {formatINR(success.amount)} · {success.description}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-xl border bg-muted/30 p-4 text-left text-sm">
            <Row label="Payment ID" value={success.id} mono />
            <Separator className="my-2" />
            <Row label="Amount" value={formatINR(success.amount)} />
            <Row label="Method" value={success.method.toUpperCase()} />
            <Row label="Status" value="Captured" />
            {success.simulated && <Row label="Mode" value="Simulated" />}
          </div>
          <div className="mt-5 flex flex-col gap-2 sm:flex-row">
            <Button variant="outline" className="flex-1" onClick={() => setSuccess(null)}>
              Buy again
            </Button>
            <Link href="/dashboard" className={cn(buttonVariants(), "flex-1")}>
              View in dashboard <ArrowRight className="size-4" />
            </Link>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div>
      {mode === "simulate" && (
        <div className="mb-6 flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-4 py-2.5 text-sm text-warning">
          <Sparkles className="mt-0.5 size-4 shrink-0" />
          <span>Simulate mode — checkout runs end-to-end without a real charge. Add Razorpay test keys to go live.</span>
        </div>
      )}
      <div className="grid gap-4 sm:grid-cols-2">
        {products.map((p) => (
          <Card key={p.id} className="flex flex-col transition-colors hover:border-primary/40">
            <CardHeader>
              <div className="flex items-start justify-between">
                <div className="grid size-11 place-items-center rounded-xl bg-secondary text-2xl">{p.emoji}</div>
                <Badge variant="secondary" className="text-sm">{formatINR(p.price)}</Badge>
              </div>
              <CardTitle className="mt-3">{p.name}</CardTitle>
              <CardDescription>{p.description}</CardDescription>
            </CardHeader>
            <CardContent className="mt-auto">
              <Button className="w-full" onClick={() => buy(p)} disabled={busyId !== null}>
                {busyId === p.id ? <Loader2 className="size-4 animate-spin" /> : <CreditCard className="size-4" />}
                {busyId === p.id ? "Processing…" : "Buy now"}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1">
      <span className="text-muted-foreground">{label}</span>
      <span className={mono ? "font-mono text-xs" : "font-medium"}>{value}</span>
    </div>
  );
}
