"use client";

import { useEffect, useState } from "react";
import { ArrowDownRight, ArrowUpRight, IndianRupee, Receipt, TrendingUp, Wallet } from "lucide-react";
import type { Metrics, Transaction } from "@/lib/types";
import { formatINR, formatNumber, formatPercent, formatDelta, timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";
import { RevenueChart, MethodChart } from "@/components/charts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

interface Payload {
  metrics: Metrics;
  mode: { razorpay: string; hermes: string };
}

export default function DashboardPage() {
  const [data, setData] = useState<Payload | null>(null);
  const [txns, setTxns] = useState<Transaction[]>([]);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const [m, t] = await Promise.all([
          fetch("/api/metrics").then((r) => r.json()),
          fetch("/api/transactions?limit=12").then((r) => r.json()),
        ]);
        if (!alive) return;
        setData(m);
        setTxns(t.transactions ?? []);
      } catch {
        /* ignore transient errors */
      }
    };
    load();
    const id = setInterval(load, 5000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, []);

  const m = data?.metrics;

  return (
    <div className="animate-fade-up space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Revenue Dashboard</h1>
          <p className="text-sm text-muted-foreground">Live payments overview · updates every 5s</p>
        </div>
        {data && (
          <div className="flex flex-wrap gap-2">
            <Badge variant={data.mode.razorpay === "live" ? "default" : "secondary"}>
              Razorpay: {data.mode.razorpay}
            </Badge>
            <Badge variant="outline">Hermes: {data.mode.hermes}</Badge>
          </div>
        )}
      </header>

      {/* KPI cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Stat label="Total Revenue" value={m ? formatINR(m.totalRevenue, { compact: true }) : null} delta={m?.deltas.revenue} icon={IndianRupee} />
        <Stat label="Transactions" value={m ? formatNumber(m.totalTransactions) : null} delta={m?.deltas.transactions} icon={Receipt} />
        <Stat label="Success Rate" value={m ? formatPercent(m.successRate) : null} delta={m?.deltas.successRate} icon={TrendingUp} />
        <Stat label="Avg Order Value" value={m ? formatINR(m.avgOrderValue, { compact: true }) : null} delta={m?.deltas.avgOrderValue} icon={Wallet} />
      </div>

      {/* charts */}
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Revenue · last 14 days</CardTitle>
            <CardDescription>Captured payments per day</CardDescription>
          </CardHeader>
          <CardContent>
            {m ? <RevenueChart data={m.revenueSeries} /> : <Skeleton className="h-64 w-full" />}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Payment Methods</CardTitle>
            <CardDescription>Share of revenue</CardDescription>
          </CardHeader>
          <CardContent>
            {m ? <MethodChart data={m.methodBreakdown} /> : <Skeleton className="h-40 w-full" />}
          </CardContent>
        </Card>
      </div>

      {/* transactions */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Transactions</CardTitle>
          <CardDescription>Newest payments across all methods</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Customer</TableHead>
                  <TableHead className="hidden sm:table-cell">Method</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden md:table-cell">When</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {txns.length === 0
                  ? Array.from({ length: 5 }).map((_, i) => (
                      <TableRow key={i}>
                        <TableCell colSpan={5}><Skeleton className="h-5 w-full" /></TableCell>
                      </TableRow>
                    ))
                  : txns.map((t) => (
                      <TableRow key={t.id}>
                        <TableCell>
                          <div className="font-medium">{t.customer}</div>
                          <div className="text-xs text-muted-foreground">{t.description}</div>
                        </TableCell>
                        <TableCell className="hidden uppercase sm:table-cell">{t.method}</TableCell>
                        <TableCell><StatusBadge status={t.status} /></TableCell>
                        <TableCell className="hidden text-muted-foreground md:table-cell">{timeAgo(t.createdAt)}</TableCell>
                        <TableCell className="text-right font-medium">{formatINR(t.amount)}</TableCell>
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function Stat({
  label,
  value,
  delta,
  icon: Icon,
}: {
  label: string;
  value: string | null;
  delta?: number;
  icon: React.ComponentType<{ className?: string }>;
}) {
  const d = delta !== undefined ? formatDelta(delta) : null;
  return (
    <Card>
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</span>
          <Icon className="size-4 text-muted-foreground" />
        </div>
        {value === null ? (
          <Skeleton className="mt-2 h-7 w-24" />
        ) : (
          <div className="mt-1.5 text-xl font-bold tracking-tight sm:text-2xl">{value}</div>
        )}
        {d && (
          <div className={cn("mt-1 flex items-center gap-1 text-xs", d.positive ? "text-success" : "text-destructive")}>
            {d.positive ? <ArrowUpRight className="size-3.5" /> : <ArrowDownRight className="size-3.5" />}
            {d.text}
            <span className="text-muted-foreground">vs last week</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function StatusBadge({ status }: { status: Transaction["status"] }) {
  const map: Record<Transaction["status"], { label: string; className: string }> = {
    captured: { label: "Captured", className: "bg-success/15 text-success border-success/20" },
    failed: { label: "Failed", className: "bg-destructive/15 text-destructive border-destructive/20" },
    refunded: { label: "Refunded", className: "bg-warning/15 text-warning border-warning/20" },
  };
  const s = map[status];
  return <Badge variant="outline" className={s.className}>{s.label}</Badge>;
}
