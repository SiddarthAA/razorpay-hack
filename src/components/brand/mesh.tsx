import { cn } from "@/lib/utils";

// Futuristic wireframe "grid floor" backdrop (Tron-style perspective grid that
// fades out). Decorative only. Place inside a `relative` container.
export function Mesh({ className }: { className?: string }) {
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 overflow-hidden", className)}>
      {/* perspective floor */}
      <div className="absolute inset-x-0 bottom-0 h-[85%] [perspective:640px]">
        <div
          className="absolute inset-x-[-25%] bottom-0 top-0 origin-bottom"
          style={{
            transform: "rotateX(74deg)",
            backgroundImage:
              "linear-gradient(to right, color-mix(in oklch, var(--foreground) 16%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in oklch, var(--foreground) 16%, transparent) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
            maskImage: "linear-gradient(to top, black, transparent 78%)",
            WebkitMaskImage: "linear-gradient(to top, black, transparent 78%)",
          }}
        />
      </div>
      {/* warm horizon glow */}
      <div
        className="absolute inset-x-0 bottom-[12%] h-40"
        style={{
          background:
            "radial-gradient(60% 100% at 50% 100%, color-mix(in oklch, var(--primary) 12%, transparent), transparent 70%)",
        }}
      />
    </div>
  );
}
