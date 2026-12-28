import { createFileRoute } from "@tanstack/react-router";

import { AuthPage } from "@/components/auth-page";
import { t } from "@/lib/i18n";

// Signed-out visitors only ever see the sign-in screen; signed-in ones are sent to their diary.
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: `Kettlebell Foundations — ${t("Sign in")}` },
      { name: "description", content: "Sign in to your private beginner kettlebell training diary." },
      { property: "og:title", content: "Kettlebell Foundations" },
      { property: "og:description", content: "A private beginner kettlebell training diary." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});
