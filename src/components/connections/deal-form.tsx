"use client";

import { useState } from "react";
import { toast } from "sonner";
import { IndianRupee, Loader2, ExternalLink } from "lucide-react";
import type { Transaction } from "@/lib/types";
import { formatINR } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/**
 * Inline "start a deal" form. Collects an amount in ₹ + a description, converts
 * to paise, POSTs /api/transactions and surfaces the Razorpay payment link.
 */
export function DealForm({
  toProfileId,
  counterpartyName,
  onClose,
}: {
  toProfileId: string;
  counterpartyName: string;
  onClose: () => void;
}) {
  const [rupees, setRupees] = useState("");
  const [description, setDescription] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const amountPaise = Math.round((Number(rupees) || 0) * 100);
  const valid = amountPaise >= 100 && description.trim().length > 0;

  async function submit() {
    if (!valid || submitting) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ toProfileId, amountPaise, description: description.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { transaction?: Transaction; error?: string };
      if (!res.ok || !data.transaction) throw new Error(data.error || "Could not create the deal");

      const txn = data.transaction;
      toast.success(`Payment link created for ${counterpartyName}`, {
        description: `${formatINR(txn.amountPaise)} · ${txn.description}`,
        action: txn.paymentUrl
          ? { label: "Open", onClick: () => window.open(txn.paymentUrl, "_blank", "noopener,noreferrer") }
          : undefined,
      });
      if (txn.paymentUrl) window.open(txn.paymentUrl, "_blank", "noopener,noreferrer");
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create the deal");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-lg border bg-muted/30 p-3">
      <p className="mb-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
        ✦ New deal // Razorpay
      </p>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="w-full sm:w-36">
          <Label htmlFor={`amount-${toProfileId}`} className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Amount (₹)
          </Label>
          <div className="relative">
            <IndianRupee className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              id={`amount-${toProfileId}`}
              type="number"
              min={1}
              inputMode="numeric"
              placeholder="0"
              value={rupees}
              onChange={(e) => setRupees(e.target.value)}
              className="pl-7"
            />
          </div>
        </div>
        <div className="w-full flex-1">
          <Label htmlFor={`desc-${toProfileId}`} className="mb-1.5 font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
            Description
          </Label>
          <Input
            id={`desc-${toProfileId}`}
            placeholder="e.g. n8n automation setup"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
          />
        </div>
      </div>
      <div className="mt-3 flex items-center justify-end gap-2">
        <Button variant="ghost" size="sm" className="rounded-full" onClick={onClose} disabled={submitting}>
          Cancel
        </Button>
        <Button size="sm" className="rounded-full" onClick={submit} disabled={!valid || submitting}>
          {submitting ? <Loader2 className="size-3.5 animate-spin" /> : <ExternalLink className="size-3.5" />}
          {amountPaise >= 100 ? `Send ${formatINR(amountPaise)}` : "Send deal"}
        </Button>
      </div>
    </div>
  );
}
