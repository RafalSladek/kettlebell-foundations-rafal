import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { RouteError, RouteNotFound, RoutePending } from "@/components/route-states";
import { SessionEditor } from "@/components/session-editor";
import { t as translateNow, useT } from "@/lib/i18n";
import { sessionsQuery, settingsQuery } from "@/lib/diary-queries";

export const Route = createFileRoute("/_authenticated/session/$id")({
  head: () => ({
    meta: [
      { title: `${translateNow("Edit workout")} — Kettlebell Foundations` },
      { name: "description", content: "Review or correct a saved workout." },
      { property: "og:title", content: "Edit workout — Kettlebell Foundations" },
      { property: "og:description", content: "Review or correct a saved workout." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  loader: async ({ context }) => {
    await Promise.all([
      context.queryClient.ensureQueryData(sessionsQuery),
      context.queryClient.ensureQueryData(settingsQuery),
    ]);
  },
  pendingComponent: RoutePending,
  errorComponent: RouteError,
  notFoundComponent: RouteNotFound,
  component: SessionPage,
});

function SessionPage() {
  const t = useT();
  const { id } = Route.useParams();
  const navigate = useNavigate();
  const { data: sessions } = useSuspenseQuery(sessionsQuery);
  const { data: settings } = useSuspenseQuery(settingsQuery);
  const session = sessions.find((s) => s.id === id);

  if (!session) return <RouteNotFound />;

  return (
    <div className="space-y-5">
      <Link to="/progress" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {t("Back to Progress")}
      </Link>
      <SessionEditor
        key={session.id}
        session={session}
        sessions={sessions}
        settings={settings}
        onDeleted={() => void navigate({ to: "/progress", replace: true })}
      />
    </div>
  );
}
