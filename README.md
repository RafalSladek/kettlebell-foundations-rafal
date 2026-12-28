# Kettlebell Foundations

A mobile-first training diary for a beginner with kettlebells, with technique videos. Available in
English, German and Polish.

**Live app**: https://kettlebell.rafal-sladek.com

## Using the app

Sign in with Google. Access is private: new sign-ups are switched off.

- **Training**: two alternating workouts (A and B), about two sessions a week. Each starts with a
  warm-up checklist, then you log weight and reps or seconds set by set. Only sets you tick as
  completed count. Starting values repeat what you last did and never go up on their own. A draft
  saves itself; a finished workout can be edited or deleted.
- **Exercises**: technique videos with cues and common mistakes, plus a watch-only library of
  beginner kettlebell exercises.
- **Progress**: totals, sessions per week, load progression, full history and a 12-week roadmap.
  Export your diary as JSON, or import an earlier export.

This is general exercise guidance, not medical advice. Stop any movement that hurts.

### Install

| Device | How |
| --- | --- |
| iPhone, iPad | Safari → Share → Add to Home Screen |
| Android | Chrome → menu → Install app |
| Windows, macOS | Edge or Chrome → install icon in the address bar |

There is no offline mode: the app needs a connection.

### Language

Pick EN, DE or PL on the sign-in screen or in the header. The first visit follows the browser
language, and the choice is remembered on that device. Videos keep their original language.

## Development

You need [Bun](https://bun.sh) and Node.js (the build script calls `node`).

```sh
bun install
bun run dev        # http://localhost:8080
bun run test       # Vitest (not `bun test`)
bunx tsc --noEmit  # type check
bun run build      # static site in dist/client
```

The app talks to a hosted Supabase project, so data entered in local development is real data.
Restart the dev server after changing `.env`.

### Layout

| Path | Contents |
| --- | --- |
| `src/routes/` | Screens; signed-in ones are under `_authenticated/` |
| `src/components/` | Workout editor, warm-up, videos, backup, language switcher |
| `src/lib/program.ts` | Exercises, workouts, warm-up, roadmap, videos |
| `src/lib/diary.ts` | Counting, suggestion and import rules (pure functions) |
| `src/lib/diary-queries.ts` | All database reads and writes |
| `src/lib/i18n.ts`, `translations.ts` | Languages |
| `supabase/` | Database migrations and auth settings |
| `public/` | Manifest, icons, video preview pictures |

### Changing content

- **Text**: wrap it in `t()` from `useT()`, using the English text as the key, and add German and
  Polish to `src/lib/translations.ts`. A test fails if one is missing.
- **Videos**: edit `VIDEOS` or `LIBRARY` in `src/lib/program.ts`. `start` and `end` (seconds) play
  only part of a YouTube video; `still` sets an own preview picture from `public/stills/`.
- **Exercise keys** are stored in saved workouts. Never rename or remove one.

## Deployment and backend

A push to `main` runs the tests and type check, builds the static site and publishes it to GitHub
Pages. There is no application server.

The backend is Supabase (database with row-level security, Google sign-in). Database and auth
changes are applied separately with the Supabase CLI; see [AGENTS.md](AGENTS.md).

To run your own copy you need a Supabase project and a Google OAuth client: put the project URL and
publishable key in `.env`, the Google client ID and secret in `.env.local` (never committed), set
your own addresses in `supabase/config.toml`, then push the migrations and config. Sign-ups are off
in that file; switch them on to create your first account.

## Credits

Videos are embedded from YouTube and belong to their creators, named under each video. The pictures
in `public/stills/` are frames from Sebastian Müller's video.
