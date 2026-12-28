import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [
    tailwindcss(),
    tsConfigPaths({ projects: ["./tsconfig.json"] }),
    // Static hosting: no server bundle, only a prerendered SPA shell.
    tanstackStart({ spa: { enabled: true } }),
    viteReact(),
  ],
  css: { transformer: "lightningcss" },
  resolve: {
    dedupe: ["react", "react-dom", "@tanstack/react-query", "@tanstack/query-core"],
  },
  // The Supabase redirect URLs and the Google OAuth origins list this port.
  server: { host: "::", port: 8080, strictPort: true },
});
