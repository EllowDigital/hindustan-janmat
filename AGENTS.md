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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.

<!-- LOVABLE:END -->

## Project rules

- Shared CMS presentation uses WorkspaceUI; the dashboard loads separately from the persistent shell, keeping section navigation lightweight. Article list filters live in the URL and apply before pagination so shortcuts and reloads show consistent results.

- Capture password-email intent before the Auth client consumes callback URLs; markers never authorize password changes, which require a verified Supabase user and provider validation. Existing non-recovery sessions must supply the current password.
- Staff invitation and reset-email actions validate active administrator permissions server-side, preserve role-assignment restrictions, and never return credentials or email tokens; email-link expiry is configured in external Supabase Auth.

- Audit cleanup is an admin-authorized server operation limited to existing `audit_logs` rows; preserve content, analytics and request buckets, and do not promise immediate database-file shrinkage.

- Public header, drawer and footer share active publication categories through `src/data/navigation.ts`; never supply template section links or accept deleted template slugs as real categories.

- Keep one mounted staff workspace across child routes; seed the UI access query only after the live guard succeeds. Use short CMS read caches, mutation invalidation and debounced list searches to reduce flashes without replacing server authorization.

- Shared pending UI lives in `src/components/loading/Loaders.tsx`; public routes use news placeholders and staff layouts use workspace placeholders so loading matches each destination without weakening auth guards.

- Keep route declarations in `src/routes`, presentation grouped under `src/components/{cms,news,layout,ui}`, public reads in `src/data`, and authorized CMS logic in `src/lib/cms`; this keeps routing and security boundaries explicit without duplicate feature folders.
- Keep only used UI scaffolding and dependencies; preserve generated integrations, migration history, operational reports, and runtime diagnostics because they support safe maintenance and recovery.

- First-admin setup accepts only the server-configured owner email and uses service-only serialized database claims; this prevents public self-promotion and concurrent bootstrap races. Passwords are set solely through Supabase email invitations, never returned by setup.

- News content lives only in `src/data/news.ts` behind query helpers (getLatest, getByCategory…); components never import raw arrays — so the data layer can be swapped for a database later.
- Interface language (`src/lib/i18n.tsx` + `src/lib/translations.ts`, persisted in localStorage) is separate from article content language (`Article.lang` / `translations`, resolved via `getContent`) — UI chrome and article text change independently.
- Language preference is read in useEffect, never during render — avoids SSR hydration mismatches.
- One dynamic `/category/$slug` route serves every section (plus `latest`); `/article/$slug` and `/search?q=` complete the public pages.
- Staff routes live under the client-only authenticated layout and all CMS operations validate active staff roles server-side; this keeps local sessions usable without trusting hidden navigation.
- CMS server functions live in src/lib/cms and privileged clients are imported only inside authorized handlers; this prevents credentials from entering browser bundles.
- Article body content is structured Tiptap JSON with normalized media IDs, never untrusted HTML; this supports safe rendering and asset-usage protection.
- Scheduled publication uses one bounded hourly PostgreSQL-only job; this avoids external callbacks and paid scheduling dependencies.
- Public query loaders use an anonymous server-function DTO and the news helper boundary, with request-scoped data passed to helpers; this avoids global SSR content state and private-data reads.
- Cloudinary uploads use signed authenticated presets with provider-side size/duration guards and atomic metadata finalization; signed transformed delivery URLs preserve private originals and optimize publication media.
- Public category DTOs retain database slugs rather than filtering to navigation constants; newly created active sections must remain readable.
- Publication branding uses foreign-key media references and reference-protected deletion; settings JSON must not become an untracked media store.
- Analytics aggregate date ranges inside PostgreSQL, while public counts and contact writes use bounded hourly buckets; limits are approximate and must not be represented as anti-bot guarantees.
- Editorial/contact activity uses database triggers and daily aggregate counters only; reader search counters never store search text or visitor identities.
- Public section/search queries paginate before DTO rendering and search an indexed simple-language article vector; out-of-range requests return empty rows safely.
- AI SEO generation runs in an editor-authorized server function through AI Gateway, with bilingual schema validation and explicit per-language application rather than automatic article writes.
- Router dehydration transfers successful query data as JSON without mutations; server-rendered publication settings must match the browser's initial cache to prevent hydration mismatches.
- Public article lists are fetched per interface language (query keys include lang) and never fall back to the other translation; this prevents duplicate bilingual stories.
- Article location is location_scope/location_state/location_city on articles with column grants for public reads; state/UP-city lists live in src/data/locations.ts.

- Public query helpers have empty defaults and never bundle sample stories; homepage sections and galleries derive from published CMS records so empty databases cannot display invented reporting.
- Nitro targets Netlify via `nitro.preset`; Lovable builds override it, so verify Netlify output from a copy built without the sandbox environment, and keep `package-lock.json` in step for Netlify installs.
