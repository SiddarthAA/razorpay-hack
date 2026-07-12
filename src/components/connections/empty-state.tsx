import type { ComponentType } from "react";
import { Plus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

export function EmptyState({
  icon: Icon,
  title,
  description,
}: {
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
}) {
  return (
    <Card className="relative">
      {/* "+" corner motif */}
      <Plus aria-hidden className="pointer-events-none absolute right-3 top-3 size-4 text-muted-foreground/40" />

      <CardContent className="flex flex-col items-center justify-center gap-4 px-6 py-14 text-center">
        <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-muted-foreground/60" />
          SYS.IDLE // NO DATA
        </span>
        <div className="grid size-12 place-items-center rounded-lg border border-border bg-muted/40 text-muted-foreground">
          <Icon className="size-6" />
        </div>
        <div className="max-w-sm">
          <p className="font-mono text-sm uppercase tracking-[0.12em]">{title}</p>
          <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>
        </div>
      </CardContent>
    </Card>
  );
}
