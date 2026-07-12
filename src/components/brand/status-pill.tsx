import { cn } from "@/lib/utils";

// Terminal-style status readout, e.g. ● SYS.ONLINE // ROOM.READY
export function StatusPill({ label = "SYS.ONLINE // ROOM.READY", className }: { label?: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground",
        className,
      )}
    >
      <span className="size-1.5 rounded-full bg-success animate-pulse-dot" />
      {label}
    </span>
  );
}
