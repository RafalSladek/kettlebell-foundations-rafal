# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Commands

Use Bun, not the `npm i` shown in the README: `bun.lock` is the committed lockfile, and the rule in `bunfig.toml` that blocks package versions published less than 24 hours ago applies only to Bun.

```sh
bun install
bun run dev                # Vite dev server
bun run build              # Static SPA build into dist/client (no server bundle deployed)
bun run test               # Vitest. Not `bun test`, which runs Bun's own runner
bunx vitest run src/test/diary.test.ts -t "zero stats"   # single test by name
bunx tsc --noEmit          # typecheck (no package script)
bunx eslint <path>         # lint the files you touched
```

`bun run lint` already fails on existing code, almost entirely Prettier formatting. Do not run `bun run format` or `eslint . --fix` as a side effect: it rewrites many files, including generated ones under `src/integrations/supabase/`.

`.env` points at the hosted Supabase project, so sign-ups and workouts made in local dev are real data. Restart the dev server after changing it.

## Architecture

TanStack Start (SPA mode, static output) + React Query + Supabase, originally built from a Lovable template. The product brief is in `README.md`.

**Data flow.** Route loaders call `ensureQueryData`, screens read with `useSuspenseQuery`, and all database access is in `src/lib/diary-queries.ts` using the browser client. The whole session history is fetched at once; statistics, suggestions and progression are derived on the client by the pure functions in `src/lib/diary.ts`. After a write, the cache is patched with `setQueryData` / `upsertInList`.

**Session editor.** `src/components/session-editor.tsx` serves both the current draft (on `/training`) and saved workouts (`/session/$id`). Drafts autosave after 800 ms through a serialized save queue and flush on unmount; completed workouts save only on an explicit button press. A partial unique index allows one draft per user (`createDraft` translates the `23505` error), which is why import accepts completed sessions only.

**Auth.** The `_authenticated` layout is `ssr: false` and checks `supabase.auth.getUser()` in `beforeLoad`. The single `onAuthStateChange` listener in `src/routes/__root.tsx` keeps routes and the query cache in step.

**No server.** `vite.config.ts` turns nitro off and enables SPA mode; only `dist/client` is deployed, with the shell copied to `index.html` and `404.html` by the build script. Server functions, `src/server.ts` and the server middleware in `src/start.ts` do not run in production. `@lovable.dev/vite-tanstack-config` still supplies the Vite plugins; see the comment in `vite.config.ts` before adding any.

## Pitfalls

- **Exercise keys in `src/lib/program.ts` are stored data.** `rowToSession` validates a row's whole `exercises` array and falls back to `[]` if any entry fails. Renaming or removing a key, or tightening the zod schemas in `diary.ts`, makes old workouts look empty, lets the next save overwrite them with nothing, and makes old export files fail to import.
- **Schema lives in `supabase/migrations/`.** `drizzle/` is left over from Lovable. `src/integrations/supabase/types.ts` mirrors the schema; regenerate it with `npx supabase gen types` rather than editing it.
- **Strict TypeScript.** `exactOptionalPropertyTypes`, `noUncheckedIndexedAccess` and `noPropertyAccessFromIndexSignature` are on (hence `process.env["NAME"]`).
- **Product rules.** Only completed sets count; suggested loads repeat the last completed ones and never increase on their own; no seeded or invented history; swings stay opt-in behind `swing_ready`; no heavy overhead pressing in the beginner plan.
