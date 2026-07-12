import type { ComponentType } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function StatCard({
  label,
  value,
  hint,
  icon: Icon,
}: {
  label: string;
  value: string | number | null;
  hint?: string;
  icon?: ComponentType<{ className?: string }>;
}) {
  return (
    <Card className="relative">
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-muted-foreground sm:text-[11px]">
            {label}
          </span>
          {Icon && <Icon className="size-4 text-muted-foreground" />}
        </div>
        {value === null ? (
          <Skeleton className="mt-3 h-8 w-24" />
        ) : (
          <div className="mt-2 font-pixel text-2xl text-primary sm:text-3xl">{value}</div>
        )}
        {hint && <div className="mt-1 font-mono text-[11px] text-muted-foreground">{hint}</div>}
      </CardContent>
    </Card>
  );
}
