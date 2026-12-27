import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";

import { BrandMark } from "@/components/brand";
import { RoutePending } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";

type Mode = "signin" | "signup" | "forgot";

const TITLES: Record<Mode, string> = {
  signin: "Sign in",
  signup: "Create your account",
  forgot: "Reset your password",
};

export function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [needsConfirm, setNeedsConfirm] = useState(false);

  useEffect(() => {
    let active = true;
    // A confirmation link that failed lands here with the reason in the address.
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const linkError = hash.get("error_description");
    if (linkError) setError(`${linkError}. Request a new link below.`);
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        if (data.session) void navigate({ to: "/training", replace: true });
        else setChecking(false);
      })
      .catch(() => {
        if (!active) return;
        setError("Couldn't check your session. Check your connection and try again.");
        setChecking(false);
      });
    return () => {
      active = false;
    };
  }, [navigate]);

  function switchMode(next: Mode) {
    setMode(next);
    setError(null);
    setNotice(null);
    setNeedsConfirm(false);
  }

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    setNeedsConfirm(false);
    const address = email.trim();
    try {
      if (mode === "signin") {
        const { error: signInError } = await supabase.auth.signInWithPassword({
          email: address,
          password,
        });
        if (signInError) {
          if (signInError.code === "email_not_confirmed") {
            setNeedsConfirm(true);
            setError("This email isn't confirmed yet. Open the confirmation link we sent you.");
          } else if (signInError.code === "invalid_credentials") {
            setError("Wrong email or password.");
          } else {
            setError(signInError.message);
          }
          return;
        }
        await navigate({ to: "/training", replace: true });
      } else if (mode === "signup") {
        if (password.length < 8) {
          setError("Use a password of at least 8 characters.");
          return;
        }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email: address,
          password,
          options: { emailRedirectTo: window.location.origin },
        });
        if (signUpError) {
          setError(signUpError.message);
          return;
        }
        if (data.session) {
          await navigate({ to: "/training", replace: true });
        } else {
          setNeedsConfirm(true);
          setNotice(
            `Check ${address} for a confirmation link. You can sign in once you've opened it.`,
          );
        }
      } else {
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(address, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (resetError) {
          setError(resetError.message);
          return;
        }
        setNotice(`If an account exists for ${address}, a reset link is on its way.`);
      }
    } catch {
      setError("Couldn't reach the server. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  async function signInWithGoogle() {
    setBusy(true);
    setError(null);
    const { error: oauthError } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    // On success the browser leaves for Google, so the button stays busy.
    if (oauthError) {
      setError(oauthError.message);
      setBusy(false);
    }
  }

  async function resendConfirmation() {
    setBusy(true);
    setError(null);
    const { error: resendError } = await supabase.auth.resend({
      type: "signup",
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin },
    });
    setBusy(false);
    if (resendError) setError(resendError.message);
    else setNotice("Confirmation email sent again. Check your inbox and spam folder.");
  }

  if (checking) {
    return (
      <div className="min-h-screen bg-background">
        <RoutePending label="Checking your session…" />
      </div>
    );
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-5 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex items-center gap-3">
          <BrandMark className="size-10" />
          <div>
            <p className="font-display text-lg font-bold leading-tight">Kettlebell Foundations</p>
            <p className="text-sm text-muted-foreground">Your private training diary</p>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-6">
          <h1 className="text-xl font-bold">{TITLES[mode]}</h1>

          <form onSubmit={onSubmit} className="mt-5 space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="h-11"
              />
            </div>
            {mode !== "forgot" && (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={() => switchMode("forgot")}
                      className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <Input
                  id="password"
                  type="password"
                  autoComplete={mode === "signup" ? "new-password" : "current-password"}
                  required
                  minLength={mode === "signup" ? 8 : undefined}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="h-11"
                />
                {mode === "signup" && (
                  <p className="text-xs text-muted-foreground">At least 8 characters.</p>
                )}
              </div>
            )}

            {error && (
              <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-sm text-foreground">
                {notice}
              </p>
            )}

            <Button type="submit" className="h-11 w-full" disabled={busy || !email.trim()}>
              {busy
                ? "Please wait…"
                : mode === "signin"
                  ? "Sign in"
                  : mode === "signup"
                    ? "Create account"
                    : "Send reset link"}
            </Button>

            {needsConfirm && email.trim() && (
              <Button type="button" variant="ghost" className="w-full" disabled={busy} onClick={resendConfirmation}>
                Resend confirmation email
              </Button>
            )}
          </form>

          {mode !== "forgot" && (
            <Button
              type="button"
              variant="outline"
              className="mt-3 h-11 w-full"
              disabled={busy}
              onClick={() => void signInWithGoogle()}
            >
              Continue with Google
            </Button>
          )}

          <div className="mt-5 border-t pt-4 text-sm text-muted-foreground">
            {mode === "signin" ? (
              <p>
                New here?{" "}
                <button type="button" onClick={() => switchMode("signup")} className="font-medium text-primary underline-offset-4 hover:underline">
                  Create an account
                </button>
              </p>
            ) : (
              <p>
                Already have an account?{" "}
                <button type="button" onClick={() => switchMode("signin")} className="font-medium text-primary underline-offset-4 hover:underline">
                  Sign in
                </button>
              </p>
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
