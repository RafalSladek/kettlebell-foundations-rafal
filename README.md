# Kettlebell Foundations

Build and name the app "Kettlebell Foundations", a mobile-first personal beginner kettlebell training diary with a clean professional fitness dashboard. Use a dark charcoal/graphite UI with fresh lime accent, generous space, readable typography, not excessive badges or decorative copy. This is a practical personal tracker, not a marketing site.

IMPORTANT: implement real authentication (Lovable Cloud/Supabase sign-up, login, logout, reset password, email confirmation as appropriate) and a persistent cloud database, so one user can log workouts on phone and desktop and see the same history. On publish, show only a login/signup page to any unauthenticated visitor; protected app routes require login. User data must be scoped by authenticated user ID, server-enforced RLS policies for all CRUD on each table; no public reads/writes; no client service role keys; derive ownership from auth.uid(), never trust arbitrary user_id supplied by client. Use explicit auth-loading/error states; do not simulate auth or use localStorage as the persistent diary. Use the free plan where possible; no paid services or upgrade without the user's approval. No real user data is seeded; all initial stats are zero. Test the auth and DB integration and build; report any unfinished work, security issues or needed approval.

Core screens: Training / Exercises / Progress, responsive nav. Available equipment 12 kg HQ Germany, 16 kg HQ Germany, 20 kg Gorilla Sports. Alternate Workout A and B, suggested 2 sessions per week, 2 sets initially, rest 60–120s or longer as needed. A: deadlift 10 reps, goblet squat 8 reps, bench-supported one-arm row 8 per side, suitcase carry 20 seconds per side. B: deadlift 10, reverse lunge 6/side, row 8/side, suitcase carry 20s/side. Each session must log by date, exercise, individual set number, weight 0/bodyweight,12,16,20kg (also configurable custom weight), actual reps or timed seconds per side, completed checkbox, duration and notes. Add/remove sets, skip/replace exercises with appropriate alternatives, log partial workouts, support editing saved sessions and deleting after confirmation. Only completed sets count. Persist drafts and completed sessions; never overwrite another user's data, no fabricated training logs. Suggest prior completed load/reps as starting values, never auto-increase. Show rest timer and set count progress. Include JSON export/validated import (explicit confirmation, no unsafe merge).

Exercise library with accurate tutorial links, thumbnails and privacy-enhanced YouTube embed on click, direct YouTube fallback, beginner cues, muscle region, start weights suggestions not targets, common mistakes and self-mark reviewed. Six tutorials: deadlift (Onnit https://www.youtube.com/watch?v=l6gDwf3xC6s), goblet squat (NASM https://www.youtube.com/watch?v=MWHIs0zxkCU), supported row (Mark Wildman https://www.youtube.com/watch?v=l_cgMGUbFfc), suitcase carry https://www.youtube.com/watch?v=SXf6ePnQMJ8, reverse lunge (Onnit https://www.youtube.com/watch?v=gWN9epxFqX8), two-hand swing (Mark Wildman https://www.youtube.com/watch?v=EIyOdqTf3r8). Swing is technique-first; only optional after user confirms a reliable hip hinge and supervised technique; not part of baseline. Stop painful movements; use bodyweight or light band alternatives. No heavy overhead presses, forced end ranges, or fast swings in beginner routine. Persistent checkbox per technique video, no false completions.

Crucial guided warm-up before each workout (about 8 minutes): 2 min gentle march/brisk walk; 1 min small comfortable shoulder/scapula movements no painful ranges; 1 min unloaded hip hinge 8–10 reps; 1 min bodyweight squat 8 reps; 1 min supported reverse lunge 5/side, comfortable range; 2 min rehearsal of first working exercise unloaded then 5 easy reps with 12kg only if comfortably light. Checklist per workout, quick segment timer; no warmup gate that forces fake completion. Link general NHS warm-up video https://www.youtube.com/watch?v=oLu9kwDzBdg and NHS source https://www.nhs.uk/live-well/exercise/how-to-warm-up-before-exercising/; mention shoulder-friendly adaptation and exercise safety (not medical diagnosis).

Progress: real data only, weekly sessions (goal 2), total sessions, sets, reps, duration, week chart, history expandable by date including every logged exercise and set, selectable exercise progression over time: weights, sets (series), reps/seconds per-side and exercise details; chart latest best load progression and table exact sets per workout. Filters, empty states, clear save/sync feedback. Beginner 12-week roadmap as guidance: weeks 1–2 technique, 3–4 repeat with consistency, 5–8 add reps/set if easy, 9–12 heavier only when ready. Sources: https://thefitnessphantom.com/kettlebell-15-minute-full-body-workout and https://thefitnessphantom.com/12-week-kettlebell-program-pdf (this is a safer custom adaptation, not the original program). 
Prioritize secure real persistence/authentication and actual tracking functions over visual embellishment. Do not pre-populate exercise history. After building, verify functionality and identify any deployment blockers.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://kettlebell-foundations-rafal.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/75375e18-cfc1-4a87-a7d4-f175815459ce).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
