import { Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";

import { useT } from "@/lib/i18n";
import { Button } from "@/components/ui/button";

export function RouteError({ error, reset }: ErrorComponentProps) {
  const t = useT();
  const router = useRouter();
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-xl font-semibold">{t("Your diary didn't load")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        {error instanceof Error && error.message
          ? error.message
          : t("The connection to your cloud diary failed.")}{" "}
        {t("Nothing was changed. Check your connection and try again.")}
      </p>
      <Button
        className="mt-6"
        onClick={() => {
          void router.invalidate();
          reset();
        }}
      >
        {t("Try again")}
      </Button>
    </div>
  );
}

export function RouteNotFound() {
  const t = useT();
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-xl font-semibold">{t("Not found")}</h1>
      <p className="mt-2 text-sm text-muted-foreground">{t("This page or workout doesn't exist.")}</p>
      <Button asChild className="mt-6">
        <Link to="/training">{t("Back to Training")}</Link>
      </Button>
    </div>
  );
}

export function RoutePending({ label }: { label?: string }) {
  const t = useT();
  return (
    <div className="flex min-h-[50vh] items-center justify-center" role="status">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <span className="size-4 animate-spin rounded-full border-2 border-muted-foreground border-t-primary" />
        {label ?? t("Loading your diary…")}
      </div>
    </div>
  );
}
