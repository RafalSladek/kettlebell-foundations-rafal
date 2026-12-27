<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Diary data is read and written from the browser Supabase client under row-level security; owner columns default to `auth.uid()` and the client never sends `user_id`. Why: ownership is enforced by the database, not by app code.
- A workout's exercises and sets are stored as validated JSON on its `workout_sessions` row (schema in `src/lib/diary.ts`). Why: one save is atomic, so drafts and edits can't be half-written.
- Counting, suggestion and import rules live as pure functions in `src/lib/diary.ts` with tests in `src/test/diary.test.ts`; static training content lives in `src/lib/program.ts`. Why: rules stay testable and separate from screens.
- Protected screens live under `src/routes/_authenticated/` (client-only gate); `/` and `/auth` both render the sign-in screen. Why: signed-out visitors must never see app screens.
