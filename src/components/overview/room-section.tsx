"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Check, Loader2, Search, UserPlus, Users } from "lucide-react";
import type { Profile } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ProfileCard } from "@/components/profile-card";
import { AttendeeSheet } from "@/components/overview/attendee-sheet";

function ConnectButton({
  profile,
  requested,
  onConnect,
}: {
  profile: Profile;
  requested: boolean;
  onConnect: (profile: Profile) => void;
}) {
  return (
    <Button
      size="sm"
      variant={requested ? "outline" : "default"}
      disabled={requested}
      aria-label={
        requested ? `Intro already requested to ${profile.fullName}` : `Connect with ${profile.fullName}`
      }
      onClick={(e) => {
        e.stopPropagation();
        onConnect(profile);
      }}
    >
      {requested ? (
        <>
          <Check className="size-3.5" />
          Requested
        </>
      ) : (
        <>
          <UserPlus className="size-3.5" />
          Connect
        </>
      )}
    </Button>
  );
}

function AttendeeCardSkeleton() {
  return (
    <Card>
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <Skeleton className="size-11 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-40" />
          </div>
          <Skeleton className="h-7 w-20 rounded-lg" />
        </div>
        <div className="space-y-1.5">
          <Skeleton className="h-5 w-full rounded-full" />
          <Skeleton className="h-5 w-4/5 rounded-full" />
        </div>
      </CardContent>
    </Card>
  );
}

export function RoomSection() {
  const [query, setQuery] = useState("");
  const [attendees, setAttendees] = useState<Profile[] | null>(null);
  const [searching, setSearching] = useState(false);
  const [requested, setRequested] = useState<Set<string>>(new Set());
  const [selected, setSelected] = useState<Profile | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setSearching(true);
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/attendees?q=${encodeURIComponent(query)}`, {
          signal: controller.signal,
        });
        const data = (await res.json()) as { attendees: Profile[] };
        setAttendees(data.attendees ?? []);
        setSearching(false);
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setAttendees([]);
          setSearching(false);
        }
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const handleConnect = useCallback((profile: Profile) => {
    setRequested((prev) => {
      if (prev.has(profile.id)) return prev;
      const next = new Set(prev);
      next.add(profile.id);
      return next;
    });
    toast.success(`Intro requested — your agent will reach out to ${profile.fullName}`);
  }, []);

  const openProfile = useCallback((profile: Profile) => {
    setSelected(profile);
    setSheetOpen(true);
  }, []);

  const count = attendees?.length ?? null;

  return (
    <section className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold tracking-tight">In the room</h2>
          <p className="text-sm text-muted-foreground">
            {count === null
              ? "Loading attendees…"
              : `${count} ${count === 1 ? "person" : "people"} ready to connect`}
          </p>
        </div>
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, skill, or need…"
            aria-label="Search attendees"
            className="h-9 pr-8 pl-8"
          />
          {searching && (
            <Loader2 className="absolute top-1/2 right-2.5 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />
          )}
        </div>
      </div>

      {attendees === null ? (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <AttendeeCardSkeleton key={i} />
          ))}
        </div>
      ) : attendees.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-2 px-6 py-12 text-center">
            <div className="flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <Users className="size-5" />
            </div>
            <p className="font-medium">No one matches “{query}” yet</p>
            <p className="max-w-sm text-sm text-muted-foreground">
              Try a different name, skill, or need — or clear the search to see everyone in the room.
            </p>
            {query && (
              <Button variant="outline" size="sm" className="mt-1" onClick={() => setQuery("")}>
                Clear search
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {attendees.map((profile) => (
            <div
              key={profile.id}
              role="button"
              tabIndex={0}
              aria-label={`View ${profile.fullName}'s profile`}
              onClick={() => openProfile(profile)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  openProfile(profile);
                }
              }}
              className="h-full cursor-pointer rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
            >
              <ProfileCard
                profile={profile}
                className="h-full"
                action={
                  <ConnectButton
                    profile={profile}
                    requested={requested.has(profile.id)}
                    onConnect={handleConnect}
                  />
                }
              />
            </div>
          ))}
        </div>
      )}

      <AttendeeSheet
        profile={selected}
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        requested={selected ? requested.has(selected.id) : false}
        onConnect={handleConnect}
      />
    </section>
  );
}
