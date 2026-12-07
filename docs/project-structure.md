# Project structure and maintenance

## Organization

The application is organized by responsibility rather than duplicating public and CMS code into new app roots. Routes stay thin and reference presentation under `src/components`; data access and authorization stay outside presentation files.

- Public rendering: `components/news` and `components/layout`.
- Staff screens: `components/cms`.
- Shared controls: `components/ui`.
- Public data: `data` with explicit news helper inputs and empty defaults.
- Staff operations: `lib/cms`, with authorization validated in server handlers.
- Generated integrations: `integrations/supabase` and `generated`.
- Tests: `test`, kept separate from generated declarations.

The `*.functions.ts` suffix identifies server-function boundaries; `*.server.ts` identifies server-only implementation. Preserve these boundaries when moving code.

## Cleanup scope

Removed unused template controls and their exclusive packages, the unused template mobile hook, and nine unreferenced sample-news image files. Existing domain features, historical database migrations, tests, operational reports, authentication storage, and error reporting are retained.

Bun is the repository package manager. Keep `bun.lock`; do not maintain a competing npm lockfile. Local incremental TypeScript cache files are disposable, not application source.

Formatting excludes generated model/database declarations, historical migrations, platform metadata, and local caches. Format edited source and documentation rather than rewriting all operational history.

## Safe maintenance

1. Check both direct imports and framework-discovered entry points before deleting a file. A route, generated declaration, or configuration can be used without an ordinary import.
2. Preserve route names and paths unless an actual navigation change is requested.
3. Retain migration history; reconciling the live database requires a separate verified database task.
4. Do not remove security checks, runtime error reporting, or tests as clutter.
5. Run regression tests after dependency changes and check public pages and staff sign-in on desktop and mobile.
6. Do not treat a signed-out sign-in check as verification of authenticated editorial or media operations.
