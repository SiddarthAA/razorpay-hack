"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Receipt, ArrowDownLeft, ArrowUpRight, ExternalLink, X } from "lucide-react";
import type { Transaction, TransactionStatus } from "@/lib/types";
import { formatINR, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ProfileAvatar } from "@/components/profile-card";
import { EmptyState } from "@/components/connections/empty-state";
import { TransactionsTableSkeleton } from "@/components/connections/skeletons";

const statusTone: Record<TransactionStatus, string> = {
  captured: "border-success/25 bg-success/10 text-success",
  pending: "border-warning/25 bg-warning/10 text-warning",
  failed: "border-destructive/25 bg-destructive/10 text-destructive",
  refunded: "border-destructive/25 bg-destructive/10 text-destructive",
};

const statusLabel: Record<TransactionStatus, string> = {
  captured: "Captured",
  pending: "Pending",
  failed: "Failed",
  refunded: "Refunded",
};

function Pill({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-[0.14em]",
        className,
      )}
    >
      {children}
    </span>
  );
}

function TransactionRow({ txn }: { txn: Transaction }) {
  const incoming = txn.direction === "incoming";
  return (
    <TableRow>
      <TableCell>
        <div className="flex items-center gap-2.5">
          <ProfileAvatar profile={txn.counterparty} className="size-8" />
          <span className="font-medium">{txn.counterparty.fullName}</span>
        </div>
      </TableCell>
      <TableCell>
        {incoming ? (
          <Pill className="border-success/25 bg-success/10 text-success">
            <ArrowDownLeft className="size-3" /> Incoming
          </Pill>
        ) : (
          <Pill className="border-primary/25 bg-primary/10 text-primary">
            <ArrowUpRight className="size-3" /> Outgoing
          </Pill>
        )}
      </TableCell>
      <TableCell className="max-w-[16rem] truncate whitespace-normal text-muted-foreground">
        {txn.description}
      </TableCell>
      <TableCell>
        <Pill className={statusTone[txn.status]}>{statusLabel[txn.status]}</Pill>
      </TableCell>
      <TableCell
        className={cn("text-right font-mono font-semibold tabular-nums", incoming ? "text-success" : "text-foreground")}
      >
        {incoming ? "+" : "−"}
        {formatINR(txn.amountPaise)}
      </TableCell>
      <TableCell className="text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] uppercase tracking-[0.14em]">{timeAgo(txn.createdAt)}</span>
          {txn.status === "pending" && txn.paymentUrl && (
            <Link
              href={txn.paymentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ variant: "outline", size: "xs" }), "rounded-full")}
            >
              <ExternalLink className="size-3" />
              Pay
            </Link>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}

export function TransactionsTab() {
  const [transactions, setTransactions] = useState<Transaction[] | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    fetch("/api/transactions")
      .then((r) => r.json())
      .then((d: { transactions: Transaction[] }) => {
        if (active) setTransactions(d.transactions ?? []);
      })
      .catch(() => active && setError(true));
    return () => {
      active = false;
    };
  }, []);

  if (error) {
    return (
      <EmptyState
        icon={X}
        title="Couldn't load transactions"
        description="We couldn't reach your deal history just now. Refresh to try again."
      />
    );
  }

  if (transactions === null) return <TransactionsTableSkeleton />;

  if (transactions.length === 0) {
    return (
      <EmptyState
        icon={Receipt}
        title="No transactions yet"
        description="Deals you broker with your connections will appear here with live Razorpay status."
      />
    );
  }

  return (
    <Card className="p-0">
      <CardContent className="p-0">
        {/* Table already scrolls horizontally on narrow screens. */}
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Counterparty
                </TableHead>
                <TableHead className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Direction
                </TableHead>
                <TableHead className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Description
                </TableHead>
                <TableHead className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Status
                </TableHead>
                <TableHead className="text-right font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  Amount
                </TableHead>
                <TableHead className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                  When
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {transactions.map((txn) => (
                <TransactionRow key={txn.id} txn={txn} />
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
