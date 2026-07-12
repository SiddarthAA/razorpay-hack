import { cn } from "@/lib/utils";

type Tone = "offer" | "want" | "neutral";

const toneClass: Record<Tone, string> = {
  offer: "border-primary/30 bg-primary/10 text-primary",
  want: "border-border bg-secondary/60 text-foreground/80",
  neutral: "border-border bg-muted/40 text-muted-foreground",
};

export function TagList({
  label,
  items,
  tone = "neutral",
  max,
  className,
}: {
  label?: string;
  items: string[];
  tone?: Tone;
  max?: number;
  className?: string;
}) {
  if (!items?.length) return null;
  const shown = max ? items.slice(0, max) : items;
  const extra = max ? items.length - shown.length : 0;
  return (
    <div className={cn("flex flex-wrap items-center gap-1.5", className)}>
      {label && (
        <span className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-muted-foreground">
          {label}
        </span>
      )}
      {shown.map((t) => (
        <span
          key={t}
          className={cn(
            "rounded-full border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider",
            toneClass[tone],
          )}
        >
          {t}
        </span>
      ))}
      {extra > 0 && <span className="font-mono text-[10px] text-muted-foreground">+{extra}</span>}
    </div>
  );
}
