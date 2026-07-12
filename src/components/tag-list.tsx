import { cn } from "@/lib/utils";

type Tone = "offer" | "want" | "neutral";

const toneClass: Record<Tone, string> = {
  offer: "border-success/25 bg-success/10 text-success",
  want: "border-primary/25 bg-primary/10 text-primary",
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
      {label && <span className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">{label}</span>}
      {shown.map((t) => (
        <span key={t} className={cn("rounded-full border px-2 py-0.5 text-xs", toneClass[tone])}>
          {t}
        </span>
      ))}
      {extra > 0 && <span className="text-xs text-muted-foreground">+{extra}</span>}
    </div>
  );
}
