import type { ElementType, ReactNode } from "react";
import { cn } from "@/lib/utils";

// Pixel/dot-matrix display heading — the signature xcty type treatment.
export function PixelHeading({
  children,
  className,
  as: Tag = "h2",
}: {
  children: ReactNode;
  className?: string;
  as?: ElementType;
}) {
  return <Tag className={cn("font-pixel uppercase leading-[0.95] tracking-tight", className)}>{children}</Tag>;
}
