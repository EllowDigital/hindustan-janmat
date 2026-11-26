# Hindustan Janmat — Phase 2 and Phase 3 implementation report

## Overall result

**Not production-complete.** Operational code and additive database improvements are present, but authenticated CMS publishing and the complete role matrix have not been exercised. Scheduling remains paused. This report explicitly distinguishes implementation from verification.

## Phase 2 — database and security

The external Supabase database retains staff profiles and trusted `user_roles`, independent of editable Auth metadata. All **18 public application tables have RLS enabled**:

`profiles`, `user_roles`, `articles`, `article_translation_groups`, `categories`, `tags`, `article_tags`, `authors`, `media_assets`, `article_media`, `media_upload_requests`, `breaking_news`, `article_view_stats`, `contact_messages`, `site_settings`, `audit_logs`, `staff_bootstrap`, `public_request_buckets`.

Additional tables support separate trusted roles, bilingual grouping, normalized asset references, pending upload authorization, serialized owner bootstrap, and bounded public submission accounting. They do not hold media binaries.

Implemented database protections include language-specific slugs, independent translation drafts, article statuses, timestamps, foreign keys, reference indexes, content validation, normalized body-image references, atomic article/tag writes, optimistic version checks, serialized upload finalization, staff-role updates and last-active-Super-Admin protection. Site logo/favicon references now have foreign keys and deletion protection. Public media reads are constrained to published time-arrived articles, active authors or publication branding; staff media reads remain role-gated.

New migration versions are tracked live and locally: `20261120023433`, `20261120023455`, `20261120023923`, `20261121033012`, `20261121033031`, `20261122062116`, `20261123033244`, `20261123033426`, `20261125024051`, `20261126134237`, `20261126134259`. Generated database types were refreshed by migration tooling. **This does not establish that the historical legacy migrations replay correctly against a fresh database.**

Anonymous Data API checks: articles/media/publication settings returned HTTP 200 with zero rows in the current empty-publication state; contacts, audit logs and profiles were refused with HTTP 401. All 18 tables were inspected for RLS. These checks do not substitute for populated-draft and real-user role-matrix tests.

Latest advisor: **one inherited security warning**, breached-password protection disabled; **11 performance warnings**, multiple permissive policies. The media-policy duplication introduced during branding integration was consolidated. No claim is made that all policies have passed adversarial role testing.

## Cloudinary

Implemented: role-verified signing, validated purposes/formats, direct browser uploads, signed authenticated upload presets, provider-side 10 MB image / 50 MB video / 120-second video guards, provider metadata verification, atomic finalization, image/video library filtering and search, metadata editing, preview, URL copying, pagination, ready-state checks, and reference-protected deletion with retry state. Featured/social/body-image selection and normalized Tiptap image IDs are connected. Source media stays in Cloudinary, not Supabase Storage.

Provider checks performed during this implementation: small signed image and video accepted; optimized signed delivery returned HTTP 200; truly unsigned authenticated-original delivery returned HTTP 401; the provider rejected an oversized file with HTTP 400 in a temporary restrictive preset; verification assets and temporary preset were deleted. Credentials were read only by server-side test code, never printed or placed in source/chat.

**Not verified:** the complete authenticated browser upload → metadata finalization → saved article → public image flow. Private transformed URLs are bearer-like access URLs; copied signed delivery links are not a promise of revocable per-viewer privacy. Provider original URLs can also already contain a signature. Replacing referenced media atomically is not implemented; choose a new asset for an article instead.

## Phase 3 — implemented CMS surfaces

| Area             | Implemented                                                                                                                                                   | Verification status                                                                                                               |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| Authentication   | `/admin/login`, forgot/reset password, profile, persistent Supabase sessions, logout, inactive rejection, client-only protected layout and server role checks | Signed-out redirects and missing recovery-link state checked; real sign-in/recovery unverified                                    |
| First admin      | Owner-email-restricted serialized invitation; password chosen through private Supabase email link                                                             | Approved testing Super Admin active and invitation accepted by provider in prior work; inbox/password completion unverified       |
| Dashboard        | Real status/reference counts, aggregate total views, recent updates, publications and audit activity                                                          | Signed-in data readback unverified                                                                                                |
| Articles         | Draft/edit/review/publish/schedule/archive/delete, permissions, version protection, maintained Tiptap editor, SEO, media pickers                              | Full authenticated editorial lifecycle unverified                                                                                 |
| Translations     | Blank opposite-language draft, shared group, status/navigation; no fabricated translation; `?lang=hi/en` slug disambiguation                                  | Implemented, real-user creation/publication unverified                                                                            |
| Taxonomy/authors | Paginated search and CRUD with relationship protections                                                                                                       | Author photo/profile association and published-author pages remain incomplete                                                     |
| Media            | Upload/filter/search/preview/edit captions/alt/credits/copy/select/delete                                                                                     | Provider-only checks passed; signed-in UI lifecycle unverified                                                                    |
| Breaking         | Bilingual CRUD, activation/order/time window, public database ticker                                                                                          | Empty public path checked; populated ticker write/readback unverified                                                             |
| Contacts         | Validated public form, honeypot/timing checks, bounded hourly buckets; private inbox/status/delete                                                            | Public form submitted successfully, record read back from database and controlled test record removed; signed-in inbox unverified |
| Staff            | Authorized invitations, permitted role assignment, activation/deactivation and serialized changes                                                             | Real-user role changes and invitations unverified                                                                                 |
| Analytics        | PostgreSQL date-range aggregation (≤90 days), daily totals, top articles/categories, publication activity; daily aggregate view recording                     | Aggregation code and functions present; populated signed-in reports unverified                                                    |
| Settings         | Name/tagline/contact/footer/default language/social links and normalized logo/favicon picker; public header/footer wiring                                     | Empty/default publication verified; saved branding readback and all SEO defaults not verified                                     |

### Scheduling

The existing PostgreSQL job `hindustan-janmat-publish-due` is **inactive**, schedule `0 * * * *`. A scheduled timestamp alone does not publish anything while paused. Activation would produce 24 runs daily and up to an hour of delay, with additional delays possible if the provider pauses an inactive free project. Keep it paused until authenticated publish/schedule/archive and media checks pass.

## Public website

The newspaper design, existing sections, homepage, language preference, article/category/search routes and phone navigation are preserved. Public reads use an anonymous server-side DTO through the news helper boundary, not a privileged public-list client. Empty production content is not filled with fake stories. New active database category slugs are retained, searchable and accessible rather than discarded against the original navigation constants. Structured body rendering supports formatting, safe links, inline image captions and credits. Article detail lookup is separate from the latest-news list.

Limits still present: homepage/category/client search read at most the latest 100 articles; complete production pagination/database search is unfinished. Trending DTO view totals remain zero rather than using readership aggregates. Dedicated author/gallery/video publication workflows and public pages are incomplete. Branding favicon updates after hydration; full server-rendered SEO/default metadata wiring is not complete.

## Verification performed

- **32 assertions passed across eight test files**, covering UI-language persistence, route matching, roles/media limits, bootstrap boundaries, safe content, production empty content, custom categories and contact validation.
- Latest automatic typecheck/build log: **build OK**. Manual production builds were not run; the platform runs build/typechecks automatically.
- **21 browser route/viewport checks** at 1280×1800, 768×1024 and 411×777: homepage, latest/national categories, search, contact, protected articles redirect and missing reset-password-link state. No page runtime errors or document horizontal overflow observed. Screenshots inspected for phone home and successful contact outcome.
- Public contact succeeded end-to-end and database persistence was verified. Test message was removed.
- Earlier checks additionally covered 64 signed-out/public page combinations and persistent English switching. Those are not authenticated CMS verification.
- No failed tests in the latest suite. Earlier type errors during category/DTO work were corrected; latest build is successful.
- Authenticated browser verification **unavailable**: session minting explicitly refused because this project uses externally managed Supabase. No passwords or user tokens were requested.

## Remaining work and external dependencies

1. Authenticated sign-in, recovery, journalist/editor/admin/Super Admin matrix, complete image/video upload/finalization, article lifecycle and public readback are unverified; this environment cannot mint an external Supabase session.
2. Scheduling intentionally paused until the real editorial/media lifecycle passes.
3. Finish public pagination/database search, readership-based trending, author/gallery/video workflows, author-photo/profile association, media replacement, complete profile options and complete SEO defaults.
4. Fresh-database migration replay reconciliation remains unverified; do not blindly replay old baseline migrations.
5. Hosted Auth redirect allowlists/email delivery/provider settings and invitation inbox completion remain unverified. The approved owner invitation already exists; do not create a duplicate first-admin account.
6. GitHub/Vercel/Netlify adapters and deployment were not verified. Current project remains TanStack Start/Cloudflare-worker compatible; no router replacement or paid dependency was introduced.
7. Final production browser-bundle credential scan remains unverified. Source boundaries keep credentials in server handlers; this is not a replacement for artifact scanning.
8. Inherited breached-password warning remains. Enabling provider protection may depend on the external provider plan; no paid upgrade was made.

Public write protection uses approximate fixed hourly hash buckets and lightweight checks, not a CAPTCHA or a guarantee against bots. Shared-address/hash collisions may reject legitimate submissions. Non-Cloudflare deployment must supply a trusted client-IP integration; without a trusted IP, public writes fail closed.

## Free-tier risks

Provider pricing pages inspected: Supabase Free lists 500 MB database, 1 GB storage, 5 GB egress plus 5 GB cached egress, 50,000 monthly active users and 500,000 Edge invocations. Cloudinary Free lists 25 shared monthly credits. Actual dashboards/terms remain authoritative. No publication bytes use Supabase Storage; internal server functions do not use Supabase Edge Functions. Video bandwidth, signed transformations, aggregate writes, audit-log growth and SQL scheduling still consume resources. No unlimited-free guarantee is made.

## Principal created/modified files

Created during this implementation: `src/lib/cms/media.ts`, `src/components/cms/MediaPicker.tsx`, `src/components/news/ArticleBody.tsx`, `src/data/publication.server.ts`, `src/lib/public-submissions.ts`, `src/lib/public-submissions.server.ts`, `src/lib/public-submissions.functions.ts`, `src/lib/publication-settings.ts`, `src/routes/contact.tsx`, `src/test/cms-media.test.ts`, `src/test/public-submissions.test.ts`, and the tool-generated additive migrations listed above.

Modified: Cloudinary/media/article/settings/records server functions; media library, rich editor, article editor, analytics/dashboard/settings screens; news helpers and DTOs; header/footer/category label/section header; article/category routes and news-card/hero/trending/video links; public-news tests; `AGENTS.md`, `roadmap.md`, and this report. Existing baseline protected routes, bootstrap and staff screens were retained rather than recreated.
