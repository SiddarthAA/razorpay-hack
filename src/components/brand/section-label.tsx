import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// Monospace section marker, e.g. [02] OPERATIONAL PROTOCOL
export function SectionLabel({
  index,
  children,
  className,
}: {
  index?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <p className={cn("font-mono text-[11px] uppercase tracking-[0.22em] text-muted-foreground", className)}>
      {index ? <span className="text-primary">[{index}]</span> : null} {children}
    </p>
  );
}
