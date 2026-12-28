## Hosting and backend

- The app is a static SPA on GitHub Pages at https://kettlebell.rafal-sladek.com. A push to `main` deploys it (`.github/workflows/pages.yml`). There is no application server.
- The backend is the owner's Supabase project `gtvbsrqcrnnqrgxgxxty`.
- **Database.** Add a migration with `npx supabase migration new <name>`, preview with `npx supabase db push --dry-run --remote`, and push only after the owner agrees.
- **Auth settings.** Keep them in `supabase/config.toml`. Run `npx supabase config diff` and get the owner's agreement before `config push`. Google credentials live in `.env.local`, and the CLI needs them exported in the shell.
- **Secrets.** `.env` is committed because the deploy build reads it, so it holds only public values. Secrets go in `.env.local`, which git ignores.

## Project rules

- Diary data is read and written from the browser Supabase client under row-level security; owner columns default to `auth.uid()` and the client never sends `user_id`. Why: ownership is enforced by the database, not by app code.
- A workout's exercises and sets are stored as validated JSON on its `workout_sessions` row (schema in `src/lib/diary.ts`). Why: one save is atomic, so drafts and edits can't be half-written.
- Counting, suggestion and import rules live as pure functions in `src/lib/diary.ts` with tests in `src/test/diary.test.ts`; static training content lives in `src/lib/program.ts`. Why: rules stay testable and separate from screens.
- Protected screens live under `src/routes/_authenticated/` (client-only gate); `/` and `/auth` both render the sign-in screen. Why: signed-out visitors must never see app screens.
- Sign-in is Google-only and new sign-ups are off (`supabase/config.toml`). Why: the site is public and the diary is private.
- UI text is translated with `t()` keyed by the English text, with German and Polish in `src/lib/translations.ts`; exercise keys stay untranslated. Why: keys are stored data.
- The app is installable through `public/manifest.webmanifest`; there is no service worker, so no offline mode.
