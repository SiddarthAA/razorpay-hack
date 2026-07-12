import { cn } from "@/lib/utils";

const STEP_LABELS = ["Connect", "Chat", "Review"];

export function StepProgress({ current, total }: { current: number; total: number }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.18em] text-muted-foreground">
        <span>
          Step <span className="text-primary">{String(current).padStart(2, "0")}</span> /{" "}
          {String(total).padStart(2, "0")}
        </span>
        <span className="text-primary">{STEP_LABELS[current - 1]}</span>
      </div>
      <div
        className="flex gap-1.5"
        role="progressbar"
        aria-valuemin={1}
        aria-valuemax={total}
        aria-valuenow={current}
        aria-label={`Step ${current} of ${total}`}
      >
        {Array.from({ length: total }).map((_, i) => (
          <span
            key={i}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors",
              i < current ? "bg-primary" : "bg-muted",
            )}
          />
        ))}
      </div>
    </div>
  );
}
