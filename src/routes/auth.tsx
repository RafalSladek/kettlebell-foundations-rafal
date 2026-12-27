import { createFileRoute } from "@tanstack/react-router";

import { AuthPage } from "@/components/auth-page";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — Kettlebell Foundations" },
      { name: "description", content: "Sign in or create an account for your private kettlebell training diary." },
      { property: "og:title", content: "Sign in — Kettlebell Foundations" },
      { property: "og:description", content: "Sign in or create an account for your private kettlebell training diary." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AuthPage,
});
