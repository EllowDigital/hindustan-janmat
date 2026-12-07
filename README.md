<div align="center">

# Hindustan Janmat

**Bilingual news publication & editorial workspace**

Public news pages paired with an authenticated staff content-management system.

![React](https://img.shields.io/badge/React-61DAFB?style=flat-square)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square)
![TanStack Start](https://img.shields.io/badge/TanStack%20Start-475569?style=flat-square)
![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?style=flat-square)
![Cloudinary](https://img.shields.io/badge/Cloudinary-3448C5?style=flat-square)

</div>

---

## Overview

- Bilingual public publication, news sections, search and location filters.
- Staff CMS for articles, media, editorial management and authorized SEO operations.
- External Supabase for authentication and structured records; Cloudinary for media.
- AI Gateway SEO suggestions through authorized server handlers.

Only staff-published stories appear publicly. An empty database deliberately produces empty news pages, not sample reporting.

## Quick start

Use Bun and the committed `bun.lock` as the dependency source of truth.

```bash
git clone https://github.com/EllowDigital/hindustan-janmat.git
cd hindustan-janmat
git switch dev
bun install
bun run dev
```

## Developer commands

| Command                          | Purpose          |
| :------------------------------- | :--------------- |
| `bun run test -- --maxWorkers=2` | Regression tests |
| `bun run lint`                   | Lint checks      |
| `bun run format`                 | Format source    |
| `bun run build`                  | Production build |
| `bun run preview`                | Preview build    |

Lovable manages editor preview builds automatically. Review [package.json](package.json) for current scripts.

## Architecture

| Location                                         | Responsibility                                              |
| :----------------------------------------------- | :---------------------------------------------------------- |
| `src/routes/`, `src/router.tsx`                  | Public and protected routes, framework entry points         |
| `src/components/news/`, `src/components/layout/` | Public article, search and navigation UI                    |
| `src/components/cms/`, `src/components/ui/`      | Staff workspace and shared controls                         |
| `src/data/`, `src/lib/`                          | Queries, translations, settings and submissions             |
| `src/lib/cms/`                                   | Validation, authorization and server-side media/SEO         |
| `src/integrations/supabase/`                     | Auth, clients and database types                            |
| `src/generated/`, `src/routeTree.gen.ts`         | Generated declarations; do not hand-edit                    |
| `src/test/`, `docs/`                             | Tests and technical guidance                                |
| `public/`, `.lovable/`                           | Static assets and platform configuration                    |
| `supabase/migrations/`                           | Historical changes; retain for audit, do not blindly replay |

## Configuration and operations

Use project Secrets for private credentials. Supabase stores media references, not media binaries. Keep credentials out of Git and documentation; use non-production services and synthetic content when testing.

| Guide                                                                        | Purpose                     |
| :--------------------------------------------------------------------------- | :-------------------------- |
| [First-admin setup](docs/first-admin-setup.md)                               | Invitation and access setup |
| [Phase 2/3 status](docs/phase-2-3-status.md)                                 | Implementation limitations  |
| [Search, analytics, SEO and media](docs/news-search-analytics-seo-status.md) | Verification status         |
| [Project structure](docs/project-structure.md)                               | Maintenance guidance        |
| [Roadmap](roadmap.md)                                                        | Remaining work              |

Outstanding authenticated workflow checks and implementation gaps remain; documentation and folder cleanup do not establish production readiness.

## Development workflow

Work on `dev` and open a pull request to `main`. Keep changes focused, document validation and protect unpublished stories, staff data and service credentials. Internal repository; confirm access and reuse rights with the maintainer.

---

<div align="center">
<sub>Developed by <a href="https://github.com/EllowDigital">EllowDigital</a></sub>
</div>
