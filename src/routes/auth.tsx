import { createFileRoute } from "@tanstack/react-router";

import { AuthPage } from "@/components/auth-page";
import { t } from "@/lib/i18n";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: `${t("Sign in")} — Kettlebell Foundations` },
      { name: "description", content: "Sign in to your private kettlebell training diary." },
      { property: "og:title", content: "Sign in — Kettlebell Foundations" },
      { property: "og:description", content: "Sign in to your private kettlebell training diary." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});
