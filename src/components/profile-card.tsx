import { MapPin } from "lucide-react";
import type { Profile } from "@/lib/types";
import { initials } from "@/lib/format";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent } from "@/components/ui/card";
import { TagList } from "@/components/tag-list";
import { GithubIcon, LinkedinIcon, XIcon } from "@/components/social-icons";

export function ProfileAvatar({ profile, className }: { profile: Profile; className?: string }) {
  return (
    <div className="relative">
      <Avatar className={cn("size-11", className)}>
        {profile.avatarUrl && <AvatarImage src={profile.avatarUrl} alt={profile.fullName} />}
        <AvatarFallback className="bg-primary/15 text-primary">{initials(profile.fullName)}</AvatarFallback>
      </Avatar>
      {profile.online && (
        <span className="absolute -bottom-0.5 -right-0.5 size-3 rounded-full border-2 border-card bg-success" />
      )}
    </div>
  );
}

function Socials({ profile }: { profile: Profile }) {
  const links = [
    { href: profile.githubUrl, icon: GithubIcon },
    { href: profile.linkedinUrl, icon: LinkedinIcon },
    { href: profile.twitterUrl, icon: XIcon },
  ].filter((l) => l.href);
  if (!links.length) return null;
  return (
    <div className="flex items-center gap-1.5">
      {links.map(({ href, icon: Icon }, i) => (
        <a
          key={i}
          href={href}
          target="_blank"
          rel="noreferrer"
          className="text-muted-foreground transition-colors hover:text-foreground"
          aria-label="social link"
        >
          <Icon className="size-4" />
        </a>
      ))}
    </div>
  );
}

/**
 * Shared attendee card. Reused on the Event Overview and inside match /
 * connection cards. Pass `action` for a trailing button and `children` for
 * extra content (e.g. a match rationale).
 */
export function ProfileCard({
  profile,
  action,
  showTags = true,
  children,
  className,
}: {
  profile: Profile;
  action?: React.ReactNode;
  showTags?: boolean;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={cn("transition-colors hover:border-primary/40", className)}>
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <ProfileAvatar profile={profile} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h3 className="truncate font-semibold">{profile.fullName}</h3>
              <Socials profile={profile} />
            </div>
            <p className="truncate text-sm text-muted-foreground">{profile.headline}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-muted-foreground">
              {profile.company && <span>{profile.company}</span>}
              {profile.location && (
                <span className="inline-flex items-center gap-0.5">
                  <MapPin className="size-3" /> {profile.location}
                </span>
              )}
            </div>
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>

        {showTags && (
          <div className="space-y-1.5">
            <TagList label="Offers" items={profile.offers} tone="offer" max={3} />
            <TagList label="Wants" items={profile.wants} tone="want" max={3} />
          </div>
        )}

        {children}
      </CardContent>
    </Card>
  );
}
