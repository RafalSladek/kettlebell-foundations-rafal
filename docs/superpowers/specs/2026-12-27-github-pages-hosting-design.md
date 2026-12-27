# Design: host at kettlebell.rafal-sladek.com without Lovable

Status: approved; repository made public for GitHub Pages.

## Intent
Run the diary at https://kettlebell.rafal-sladek.com for free, with no Lovable hosting or backend, with Google sign-in.

## Approaches
1. **Static site on GitHub Pages + own free Supabase project (chosen).** Keeps the data layer and row-level security. Free projects pause after about 7 days of low activity.
2. Cloudflare Workers + D1. No pausing expected, but data access, login and ownership checks must be rewritten.
3. GitHub Pages + Firebase. Data layer, login and security rules must be rewritten.

## Design
- **Backend:** new Supabase project; apply `drizzle/migrations/0000_create_training_diary.sql` unchanged.
- **Config:** replace the Supabase values in `.env` (URL and publishable key only, never the service role key).
- **Login:** add "Continue with Google" using `supabase.auth.signInWithOAuth`, returning to the site origin. Keep email and password. Supabase's built-in mail sender is very limited, so confirmation and reset mail needs custom SMTP if others will use the app.
- **Build:** TanStack Start SPA mode with nitro off, static output, `404.html` copy of the shell so deep links load. Base path stays `/`; the custom domain is set in the repository Pages settings.
- **Deploy:** GitHub Actions workflow on push to `main`: install with Bun, test, typecheck, build, publish to Pages.
- **DNS (Cloudflare):** `CNAME kettlebell -> rafalsladek.github.io`, DNS only.
- **Docs:** update `AGENTS.md`, `CLAUDE.md` and `README.md` so they no longer send database changes through Lovable.

## Done by the owner
Create the Supabase project and Google OAuth client (redirect URI `https://<project-ref>.supabase.co/auth/v1/callback`); set the Supabase site URL and redirect allow list (site, `/reset-password`, `http://localhost:8080`); add the DNS record; disconnect Lovable's GitHub sync before merging to `main`.

## Existing data
Accounts do not move. Completed workouts move by JSON export and import; custom weights and video ticks do not.

## Non-goals
Schema changes, new features, moving off Supabase.

## Verified
The static build works with `@lovable.dev/vite-tanstack-config` (`nitro: false`, `spa.enabled`). Deep links opened signed out log React error #418 and still render.
