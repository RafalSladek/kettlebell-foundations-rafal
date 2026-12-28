import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";

import { BrandMark } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { RoutePending } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import { useT } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";

export function AuthPage() {
  const t = useT();
  const navigate = useNavigate();
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    // A refused sign-in lands here with the reason in the address.
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const query = new URLSearchParams(window.location.search);
    const linkError = hash.get("error_description") ?? query.get("error_description");
    if (linkError) setError(linkError);
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return;
        if (data.session) void navigate({ to: "/training", replace: true });
        else setChecking(false);
      })
      .catch(() => {
        if (!active) return;
        setError(t("Couldn't check your session. Check your connection and try again."));
        setChecking(false);
      });
    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- check once, not on every language switch
  }, [navigate]);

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

  if (checking) {
    return (
      <div className="min-h-screen bg-background">
        <RoutePending label={t("Checking your session…")} />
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
            <p className="text-sm text-muted-foreground">{t("Your private training diary")}</p>
          </div>
        </div>

        <div className="rounded-xl border bg-card p-6">
          <h1 className="text-xl font-bold">{t("Sign in")}</h1>
          {error && (
            <p
              role="alert"
              className="mt-4 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          )}
          <Button
            type="button"
            className="mt-5 h-11 w-full"
            disabled={busy}
            onClick={() => void signInWithGoogle()}
          >
            {busy ? t("Please wait…") : t("Continue with Google")}
          </Button>
        </div>
        <div className="mt-4 flex justify-center">
          <LanguageSwitcher />
        </div>
      </div>
    </main>
  );
}
