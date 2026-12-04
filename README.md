# Hindustan Janmat

Bilingual news publication and staff CMS built with React, TanStack Start, TypeScript, Tailwind CSS, external Supabase, and Cloudinary.

Public pages show only staff-published stories. An empty content database deliberately produces empty news pages, not sample reporting.

## Development

Use Bun and the committed `bun.lock` as the dependency source of truth:

```sh
bun install
bun run dev
bun run test -- --maxWorkers=2
```

Other scripts: `bun run lint`, `bun run format`, `bun run build`, and `bun run preview`. The Lovable editor manages preview builds automatically.

## Folder map

| Location                     | Responsibility                                                                                      |
| ---------------------------- | --------------------------------------------------------------------------------------------------- |
| `src/routes/`                | Public pages, staff sign-in/recovery pages, and protected CMS route declarations                    |
| `src/components/news/`       | Story lists, article rendering, section headers, and location filters                               |
| `src/components/layout/`     | Public header, footer, and search dialog                                                            |
| `src/components/cms/`        | Staff workspace, article editor, media library, and management screens                              |
| `src/components/ui/`         | Shared controls used by the application                                                             |
| `src/data/`                  | Public publication queries, news helpers, search, and location lists                                |
| `src/lib/cms/`               | CMS validation, permissions, authorized server functions, and media/SEO operations                  |
| `src/lib/`                   | Interface translations, publication settings, public submissions, and error handling                |
| `src/integrations/supabase/` | Supabase clients, authentication middleware, and generated database types                           |
| `src/generated/`             | Generated AI Gateway model declarations; do not hand-edit                                           |
| `src/test/`                  | Regression tests and test setup                                                                     |
| `public/`                    | Static favicon and crawler configuration                                                            |
| `supabase/migrations/`       | Historical database changes; retain for audit, do not blindly replay against a replacement database |
| `docs/`                      | Setup instructions, verification reports, and project structure guidance                            |
| `.lovable/`                  | Platform configuration and project planning metadata                                                |

`src/router.tsx`, `src/start.ts`, `src/server.ts`, and `src/routes/__root.tsx` are framework entry points. `src/routeTree.gen.ts` is generated from route files.

## Connected services and secrets

- External Supabase holds structured records and staff authentication.
- Cloudinary holds publication images and videos; Supabase stores media references, never media binaries.
- AI SEO suggestions use AI Gateway from authorized server handlers.
- Configure private credentials through project Secrets. Never commit secret values or copy them into documentation.

## Operations and remaining verification

- [First-admin invitation setup](docs/first-admin-setup.md)
- [Phase 2/3 implementation status and limitations](docs/phase-2-3-status.md)
- [Search, analytics, Cloudinary, and AI SEO verification](docs/news-search-analytics-seo-status.md)
- [Project structure and maintenance](docs/project-structure.md)
- [Outstanding work](roadmap.md)

These reports contain outstanding authenticated workflow checks and implementation gaps; folder cleanup does not establish production readiness.
