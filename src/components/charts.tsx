"use client";

import {
  Area,
  AreaChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { Breakdown, RevenuePoint } from "@/lib/types";
import { formatINR } from "@/lib/format";

const CHART_COLORS = [
  "var(--chart-1)",
  "var(--chart-2)",
  "var(--chart-3)",
  "var(--chart-4)",
  "var(--chart-5)",
];

const tooltipStyle = {
  background: "var(--popover)",
  border: "1px solid var(--border)",
  borderRadius: 12,
  color: "var(--popover-foreground)",
  fontSize: 12,
} as const;

export function RevenueChart({ data }: { data: RevenuePoint[] }) {
  const chartData = data.map((p) => ({
    label: new Date(p.date).toLocaleDateString("en-IN", { day: "numeric", month: "short" }),
    rupees: p.revenue / 100,
  }));
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.5} />
              <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis
            dataKey="label"
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            interval="preserveStartEnd"
            minTickGap={24}
          />
          <YAxis
            tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
            axisLine={false}
            tickLine={false}
            width={48}
            tickFormatter={(v) => formatINR(Number(v) * 100, { compact: true })}
          />
          <Tooltip
            cursor={{ stroke: "var(--chart-1)", strokeWidth: 1, strokeDasharray: "4 4" }}
            contentStyle={tooltipStyle}
            formatter={(v) => [formatINR(Number(v) * 100), "Revenue"] as [string, string]}
          />
          <Area type="monotone" dataKey="rupees" stroke="var(--chart-1)" strokeWidth={2} fill="url(#rev)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function MethodChart({ data }: { data: Breakdown[] }) {
  const chartData = data.map((b) => ({ name: b.label, value: b.revenue / 100 }));
  const total = chartData.reduce((s, d) => s + d.value, 0);
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row">
      <div className="h-40 w-40 shrink-0">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={chartData} dataKey="value" nameKey="name" innerRadius={44} outerRadius={68} paddingAngle={2} stroke="none">
              {chartData.map((_, i) => (
                <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip contentStyle={tooltipStyle} formatter={(v) => formatINR(Number(v) * 100)} />
          </PieChart>
        </ResponsiveContainer>
      </div>
      <ul className="w-full flex-1 space-y-2 text-sm">
        {data.map((b, i) => (
          <li key={b.key} className="flex items-center gap-2">
            <span className="size-2.5 rounded-sm" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
            <span className="flex-1">{b.label}</span>
            <span className="text-muted-foreground">{total ? Math.round((b.revenue / 100 / total) * 100) : 0}%</span>
            <span className="w-20 text-right font-medium">{formatINR(b.revenue, { compact: true })}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
