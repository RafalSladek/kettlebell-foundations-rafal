import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";

import { BrandMark } from "@/components/brand";
import { RoutePending } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set a new password — Kettlebell Foundations" },
      { name: "description", content: "Choose a new password for your Kettlebell Foundations account." },
      { property: "og:title", content: "Set a new password — Kettlebell Foundations" },
      { property: "og:description", content: "Choose a new password for your Kettlebell Foundations account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

type Phase = "checking" | "ready" | "invalid" | "done";

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<Phase>("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    // Read the link before the session library consumes it.
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const query = new URLSearchParams(window.location.search);
    const isRecovery = hash.get("type") === "recovery" || query.has("code") || query.get("type") === "recovery";
    const linkError = hash.get("error_description") ?? query.get("error_description");

    const { data: listener } = supabase.auth.onAuthStateChange((event) => {
      if (active && event === "PASSWORD_RECOVERY") setPhase("ready");
    });

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        if (linkError) {
          setError(linkError);
          setPhase("invalid");
        } else if (isRecovery && data.session) {
          setPhase("ready");
        } else {
          setPhase((current) => (current === "ready" ? current : "invalid"));
        }
      })
      .catch(() => {
        if (active) setPhase("invalid");
      });

    return () => {
      active = false;
      listener.subscription.unsubscribe();
    };
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Use a password of at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return;
    }
    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (updateError) {
      setError(updateError.message);
      return;
    }
    setPhase("done");
  }

  if (phase === "checking") {
    return (
      <div className="min-h-screen bg-background">
        <RoutePending label="Checking your reset link…" />
      </div>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <BrandMark className="size-10" />
          <p className="font-display text-lg font-bold">Kettlebell Foundations</p>
        </div>
        <div className="rounded-xl border bg-card p-6">
          {phase === "invalid" && (
            <>
              <h1 className="text-xl font-bold">This reset link doesn't work</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                {error ?? "It may have expired or already been used."} Request a new one from the sign-in screen.
              </p>
              <Button asChild className="mt-5 h-11 w-full">
                <Link to="/auth">Back to sign in</Link>
              </Button>
            </>
          )}
          {phase === "done" && (
            <>
              <h1 className="text-xl font-bold">Password updated</h1>
              <p className="mt-2 text-sm text-muted-foreground">You're signed in with your new password.</p>
              <Button className="mt-5 h-11 w-full" onClick={() => void navigate({ to: "/training", replace: true })}>
                Open my diary
              </Button>
            </>
          )}
          {phase === "ready" && (
            <>
              <h1 className="text-xl font-bold">Set a new password</h1>
              <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
                <div className="space-y-2">
                  <Label htmlFor="new-password">New password</Label>
                  <Input id="new-password" type="password" autoComplete="new-password" className="h-11" value={password} onChange={(e) => setPassword(e.target.value)} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Repeat new password</Label>
                  <Input id="confirm-password" type="password" autoComplete="new-password" className="h-11" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
                </div>
                {error && (
                  <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                    {error}
                  </p>
                )}
                <Button type="submit" className="h-11 w-full" disabled={busy}>
                  {busy ? "Saving…" : "Save new password"}
                </Button>
              </form>
            </>
          )}
        </div>
      </div>
    </main>
  );
}
