"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Users, Handshake, Settings, Menu, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { StatusPill } from "@/components/brand/status-pill";
import { isSupabaseConfigured } from "@/lib/supabase";

const LINKS = [
  { href: "/room", label: "Room", icon: Users },
  { href: "/connections", label: "Connections", icon: Handshake },
  { href: "/settings", label: "Settings", icon: Settings },
];

function Brand() {
  return (
    <Link href="/room" className="flex items-center gap-2">
      <span className="grid size-7 place-items-center rounded-md border border-primary/40 bg-primary/10 text-primary">
        ✦
      </span>
      <span className="font-pixel text-lg lowercase tracking-tight">xcty</span>
    </Link>
  );
}

function SignOut({ className }: { className?: string }) {
  if (!isSupabaseConfigured()) return null;
  return (
    <form action="/auth/signout" method="post" className={className}>
      <button
        type="submit"
        className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:bg-secondary/60 hover:text-foreground"
      >
        <LogOut className="size-3.5" /> Sign out
      </button>
    </form>
  );
}

export function Nav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const hidden = pathname === "/" || pathname.startsWith("/onboarding") || pathname.startsWith("/auth");
  const isActive = (href: string) => pathname === href || pathname.startsWith(href + "/");

  if (hidden) return null;

  return (
    <header className="sticky top-0 z-30 border-b border-border bg-background/70 backdrop-blur-xl">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <div className="flex items-center gap-4">
          <Brand />
          <StatusPill className="hidden md:inline-flex" />
        </div>

        {/* Desktop */}
        <nav className="hidden items-center gap-1 sm:flex">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.14em] transition-colors",
                isActive(href)
                  ? "bg-secondary text-foreground"
                  : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
              )}
            >
              <Icon className="size-3.5" />
              {label}
            </Link>
          ))}
          <SignOut className="ml-1" />
        </nav>

        {/* Mobile */}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger
            aria-label="Open menu"
            className={cn(buttonVariants({ variant: "ghost", size: "icon" }), "sm:hidden")}
          >
            <Menu className="size-5" />
          </SheetTrigger>
          <SheetContent side="right" className="w-64">
            <SheetHeader>
              <SheetTitle className="text-left font-pixel text-lg lowercase">xcty</SheetTitle>
            </SheetHeader>
            <nav className="mt-2 flex flex-col gap-1 px-2">
              {LINKS.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    "flex items-center gap-2.5 rounded-lg px-3 py-2.5 font-mono text-xs uppercase tracking-[0.14em] transition-colors",
                    isActive(href)
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground",
                  )}
                >
                  <Icon className="size-4" />
                  {label}
                </Link>
              ))}
              <SignOut className="mt-1 px-1" />
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  );
}
