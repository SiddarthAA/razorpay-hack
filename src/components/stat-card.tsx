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
    <Card>
      <CardContent className="p-4 sm:p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground sm:text-sm">{label}</span>
          {Icon && <Icon className="size-4 text-muted-foreground" />}
        </div>
        {value === null ? (
          <Skeleton className="mt-2 h-7 w-20" />
        ) : (
          <div className="mt-1.5 text-xl font-bold tracking-tight sm:text-2xl">{value}</div>
        )}
        {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
      </CardContent>
    </Card>
  );
}
