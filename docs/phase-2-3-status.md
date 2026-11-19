# Hindustan Janmat — implementation and verification status

## Status

Phase 2 and Phase 3 are **not production-complete**. This report distinguishes implemented code from verified behavior; an existing screen is not proof that the complete workflow works.

## Implemented

- Existing 16-table external Supabase schema retained, with RLS and separate trusted roles. No publication files in Supabase Storage.
- Atomic article/tag/body-media writer, optimistic article version checking, social-image reference protection, serialized staff role updates and last-active-Super-Admin protection.
- Protected editorial routes, active-role server authorization, bearer attachment, sign-in, sign-out, recovery and invited-password pages.
- Real-data dashboard, paginated/searchable records, taxonomy/author/breaking forms, private inbox status updates, staff invitations and activation, profile editing, settings form and bounded analytics reads.
- Maintained Tiptap editor, create/update/draft/review/publish/schedule/archive actions and private preview. Structured body validation rejects executable links and unmanaged images.
- Authenticated Cloudinary upload signatures, server metadata verification, private preview URL generation and reference-protected deletion/retry state. These are implemented but not provider-tested.
- Public homepage/category/search/article loaders now read bounded published records using an anonymous client and RLS. Empty production content is not replaced with demo reporting. Existing newspaper navigation and language controls remain.
- Public breaking ticker reads active, time-valid breaking records. Staff sign-in link added to footer.

## Verified

- Latest automatic build reports success.
- Five test files: 18 assertions passed, covering language behavior, route matching, role/media rules and structured-content validation.
- Browser: homepage loads real empty publication state; category and search load; signed-out `/admin/articles` redirects to `/admin/login`; mobile sign-in at 390px has no horizontal overflow.
- Expanded browser audit: 32 destinations at 1280×1800 and 390×844 (64 checks), including all established news sections, search, missing-article state, three public staff-access pages and every protected CMS destination. No page runtime errors or document horizontal overflow were recorded. Protected destinations were checked only for their signed-out redirect, not their operational content.
- Confirmed English preference survives reload; search opens, submits and reads its query back on the following results page; expired password links show an error without updating a password. Fixed search-dialog controls extending outside their frame and overlapping the close control, and connected suggestions to published records. The configured interface has one light theme; no user-selectable dark theme exists.
- Latest database advisor: no security findings; 12 performance findings from multiple permissive policies remain.
- Hourly SQL publication job exists but is deliberately **paused**, pending complete publication/media verification. At activation it runs 24 times daily with up to one-hour delay; provider inactivity pauses can delay it further.

## Unfinished or unverified

- Full real-user role-matrix tests, hosted Auth configuration, invitation delivery/recovery and first Super Admin activation.
- Real authenticated image/video upload, preview, finalization and deletion readback. Provider-enforced restrictive upload presets, atomic concurrent finalization and publication-safe Cloudinary delivery are unfinished.
- Media replacement, selection in featured/social/body fields, metadata/caption/credit editing, type filters and in-app image/video inspection.
- Translation creation/linking/status navigation; language-specific article URLs are not yet disambiguated when both languages share a slug.
- Safe normalized rich-body public rendering: current public body renderer shows extracted text rather than complete formatting/media.
- Production pagination beyond the latest 100 public stories, database-native search, dynamic categories outside the established navigation set, true readership increments/trending aggregates and author/gallery/video integration.
- Public abuse-protected contact form; settings are stored but not yet wired to every public brand/contact/SEO field, logo or favicon.
- Article filters, unsaved-change protections, comprehensive confirmation/toast states and complete profile options.
- Fresh-database migration replay reconciliation: historical migrations describe different legacy baselines; do not replay them blindly against the replacement database.
- Deployment adapters and GitHub/Vercel/Netlify publish verification. No production deployment was performed.

## External setup required

1. In the external Supabase dashboard, create or invite the owner's intended Auth account; never share its password in chat.
2. Provide its account ID for explicit first-Super-Admin approval. No first-user automatic promotion is implemented.
3. Configure Auth redirect allowlists for the exact preview/published `/admin/reset-password` addresses, email/password provider, no public staff registration, and email delivery. These hosted settings are not verified.
4. Keep the publication job paused until the media and publish/schedule/archive flows have passed real authenticated checks.

Authenticated browser-session injection is unavailable for this external Supabase project. Signed-out and public checks do not verify staff publishing; this limitation must remain explicit.

## Cost and security cautions

No paid package or service was added. Supabase free allowances and Cloudinary shared credits are limits, not guarantees of free unlimited operation. Bound queries, media size limits and hourly scheduling reduce risk; Cloudinary transformations/video delivery and Supabase egress still require monitoring. Secret values were not copied into source or chat; a production bundle secret scan is still required before readiness can be claimed.

## Principal files

`src/lib/cms/*`, `src/components/cms/*`, protected `_authenticated.admin*` routes, public `src/routes/index.tsx`, `category.$slug.tsx`, `article.$slug.tsx`, `search.tsx`, `src/data/news.ts`, `src/data/publication.functions.ts`, `src/data/publication.tsx`, and `src/test/cms-*.test.ts`.
Additive migrations: `20261114172015_*`, `20261116090028_*`, `20261116090050_*`. The named cron job is configured externally in PostgreSQL and currently inactive.
