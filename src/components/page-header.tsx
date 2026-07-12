import type { ReactNode } from "react";
import { PixelHeading } from "@/components/brand/pixel-heading";
import { SectionLabel } from "@/components/brand/section-label";

export function PageHeader({
  title,
  subtitle,
  action,
  index,
  label,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  index?: string;
  label?: string;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        {(index || label) && <SectionLabel index={index}>{label ?? ""}</SectionLabel>}
        <PixelHeading className="mt-2 text-2xl sm:text-3xl">{title}</PixelHeading>
        {subtitle && <p className="mt-2 max-w-2xl text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {action && <div className="flex items-center gap-2">{action}</div>}
    </header>
  );
}
