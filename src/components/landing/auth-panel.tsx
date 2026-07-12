import { ArrowRight, Loader2, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PixelHeading } from "@/components/brand/pixel-heading";
import { SectionLabel } from "@/components/brand/section-label";

const fieldLabel = "font-mono text-[11px] uppercase tracking-[0.16em] text-muted-foreground";

type AuthPanelProps = {
  demo: boolean;
  username: string;
  password: string;
  loading: boolean;
  onUsernameChange: (value: string) => void;
  onPasswordChange: (value: string) => void;
  onSignIn: () => void;
  onSignUp: () => void;
  onEnterDemo: () => void;
  onSkipToRoom: () => void;
};

// RIGHT column of the landing hero: the terminal-styled auth console. Renders
// the demo-mode card or the real sign in / sign up form. Presentational only —
// all auth logic lives in the page and is wired through these callbacks.
export function AuthPanel({
  demo,
  username,
  password,
  loading,
  onUsernameChange,
  onPasswordChange,
  onSignIn,
  onSignUp,
  onEnterDemo,
  onSkipToRoom,
}: AuthPanelProps) {
  return (
    <section className="animate-fade-up">
      <Card className="relative mx-auto w-full max-w-md">
        <Plus aria-hidden className="pointer-events-none absolute right-4 top-4 size-4 text-primary/40" />
        {demo ? (
          <>
            <CardHeader>
              <SectionLabel index="00">Demo Mode</SectionLabel>
              <PixelHeading className="mt-2 text-xl">Explore the demo</PixelHeading>
              <CardDescription className="mt-1">
                Supabase isn&apos;t connected yet, so login is off. Jump straight into the experience —
                add Supabase keys to enable real accounts.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full rounded-full" onClick={onEnterDemo}>
                Enter the demo <ArrowRight className="size-4" />
              </Button>
              <Button variant="outline" className="w-full rounded-full" onClick={onSkipToRoom}>
                Skip to the room
              </Button>
            </CardContent>
          </>
        ) : (
          <>
            <CardHeader>
              <SectionLabel index="00">Access</SectionLabel>
              <PixelHeading className="mt-2 text-xl">Join the event</PixelHeading>
              <CardDescription className="mt-1">
                Sign in or create an account to enter the room.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Tabs defaultValue="signin">
                <TabsList className="w-full">
                  <TabsTrigger value="signin">Sign in</TabsTrigger>
                  <TabsTrigger value="signup">Sign up</TabsTrigger>
                </TabsList>
                <div className="mt-4 space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="username" className={fieldLabel}>
                      Username
                    </Label>
                    <Input
                      id="username"
                      type="text"
                      autoCapitalize="none"
                      autoComplete="username"
                      value={username}
                      onChange={(e) => onUsernameChange(e.target.value)}
                      placeholder="pick a username"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="password" className={fieldLabel}>
                      Password
                    </Label>
                    <Input
                      id="password"
                      type="password"
                      value={password}
                      onChange={(e) => onPasswordChange(e.target.value)}
                      placeholder="••••••••"
                    />
                  </div>
                </div>
                <TabsContent value="signin" className="mt-4">
                  <Button className="w-full rounded-full" onClick={onSignIn} disabled={loading || !username || !password}>
                    {loading ? <Loader2 className="size-4 animate-spin" /> : null} Sign in
                  </Button>
                </TabsContent>
                <TabsContent value="signup" className="mt-4">
                  <Button className="w-full rounded-full" onClick={onSignUp} disabled={loading || !username || !password}>
                    {loading ? <Loader2 className="size-4 animate-spin" /> : null} Create account
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </>
        )}
      </Card>
    </section>
  );
}
