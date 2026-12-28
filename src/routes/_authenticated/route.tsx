import { useQueryClient } from "@tanstack/react-query";
import {
  createFileRoute,
  Link,
  Outlet,
  redirect,
  useNavigate,
  useRouter,
  type ErrorComponentProps,
} from "@tanstack/react-router";
import { BarChart3, BookOpen, Dumbbell, LogOut, UserRound } from "lucide-react";

import { BrandMark } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { RoutePending } from "@/components/route-states";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { t as translateNow, useT } from "@/lib/i18n";
import { supabase } from "@/integrations/supabase/client";

// Everything under this layout needs a signed-in user. The session lives in the browser, so the
// check runs client-side; the database enforces ownership on every read and write regardless.
export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();
    if (data.user) return { user: { id: data.user.id, email: data.user.email ?? "" } };
    if (error && error.name === "AuthRetryableFetchError") {
      throw new Error(translateNow("Couldn't reach the server to verify your session."));
    }
    throw redirect({ to: "/auth" });
  },
  pendingMs: 0,
  pendingComponent: SessionPending,
  errorComponent: SessionError,
  component: AppShell,
});

function SessionPending() {
  const t = useT();
  return (
    <div className="min-h-screen bg-background">
      <RoutePending label={t("Checking your session…")} />
    </div>
  );
}

function SessionError({ error, reset }: ErrorComponentProps) {
  const t = useT();
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-5">
      <div className="max-w-sm text-center">
        <h1 className="text-xl font-bold">{t("Couldn't verify your session")}</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {error instanceof Error ? error.message : t("Something went wrong.")}{" "}
          {t("Your diary is safe; check your connection and try again.")}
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
    </div>
  );
}

const NAV = [
  { to: "/training", label: "Training", icon: Dumbbell },
  { to: "/exercises", label: "Exercises", icon: BookOpen },
  { to: "/progress", label: "Progress", icon: BarChart3 },
] as const;

function AppShell() {
  const t = useT();
  const { user } = Route.useRouteContext();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-5xl items-center gap-6 px-4 sm:px-6">
          <Link to="/training" className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="size-7 shrink-0" />
            <span className="truncate font-display text-base font-bold">Kettlebell Foundations</span>
          </Link>
          <nav className="hidden items-center gap-1 md:flex" aria-label={t("Main")}>
            {NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                activeProps={{ className: "bg-secondary text-foreground" }}
              >
                {t(item.label)}
              </Link>
            ))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <LanguageSwitcher />
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={t("Account")}>
                  <UserRound />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                <DropdownMenuLabel className="font-normal">
                  <span className="block text-xs text-muted-foreground">{t("Signed in as")}</span>
                  <span className="block truncate text-sm">{user.email}</span>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={() => void signOut()}>
                  <LogOut />
                  {t("Sign out")}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 sm:px-6 md:pb-12 md:pt-8">
        <Outlet />
      </main>

      <nav
        aria-label={t("Main")}
        className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 backdrop-blur md:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 pb-[env(safe-area-inset-bottom)]">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex h-16 flex-col items-center justify-center gap-1 text-xs font-medium text-muted-foreground"
              activeProps={{ className: "text-primary" }}
            >
              <item.icon className="size-5" />
              {t(item.label)}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  );
}
