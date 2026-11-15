# Hindustan Janmat — Operational publishing platform

## Audit findings

- The live external Supabase project contains all 16 existing application tables, including trusted roles, real translation groups, normalized media usage and upload-request records. Every table has RLS enabled. Do not recreate them.
- Anonymous users lack access to contact messages and audit logs. Staff clients cannot assign roles or activate themselves. Two existing security-advisor warnings remain; inspect the precise functions before changing privileges.
- There are no staff Auth accounts. First-super-admin bootstrap and hosted email/password configuration are not yet verified.
- Cloudinary credentials were securely saved earlier. There is no implemented upload, verification, deletion or media-library flow. Verify availability and provider access without reading or logging secret values.
- Public pages still use labelled demo content. No CMS or authentication routes exist. The shared newspaper layout currently wraps every page; admin pages need their own shell.
- Generated types include the tables, but local migration history and completion records do not fully reflect the previous live security updates. Reconcile actual state before further migrations.
- Current official pricing confirms Supabase Free: 500 MB database, 50,000 MAU, 5 GB egress plus 5 GB cached egress, and inactivity pause after one week; Cloudinary Free: 25 shared monthly credits.

## 1. Complete database and security

Inspect all remaining source files, migrations, constraints, indexes, policies and function grants. Keep existing records and tables; apply only missing, additive migrations through the migration tool.

- Retain staff profiles and separate trusted roles. Avatar references use Cloudinary media records; never add an editable role to profiles.
- Implement caller-authorized staff management with no self-promotion, admin restrictions to lower roles, super-admin-only super-admin assignment, and protection for the last active super-admin. Serialize competing role changes.
- Add atomic article save operations for content, tags and media references, with ownership, role, status, language and timestamp validation. Versioned rich-text content must normalize every embedded media reference.
- Add social-sharing media references if missing, with the same reference/deletion protections.
- Protect provider asset identities and verification fields; client-editable fields remain alt text, captions and credit.
- Complete publication validation for accessible media and inactive taxonomy. Keep Hindi and English publication independent.
- Add narrowly scoped public settings projections; credentials never enter site_settings.
- Provide bounded contact validation and short-lived abuse control without permanent visitor tracking. Aggregate views through server-only increments with bounded acceptance rules.
- Review and address security-advisor findings without disabling RLS or modifying managed schemas.

## 2. Cloudinary media workflow

Build authenticated, active-role-verified upload authorization, direct browser uploads and server-verified finalization.

- Fixed allowlisted purpose, folder, resource type and format; server-generated asset identity, overwrite disabled, restrictive signed presets and bounded upload authorization.
- Proposed operational ceilings: images 10 MB; videos 50 MB and 120 seconds. Enforce provider-side limits where supported and verify size/type/duration before finalization; document post-upload checks that cannot prevent provider consumption.
- Provider upload signatures have approximately one-hour validity; a shorter app authorization does not shorten Cloudinary's signature validity. Finalization is idempotent and checks the upload request and actual provider metadata.
- Return only necessary upload parameters. Never expose API secrets, service credentials or raw provider error bodies.
- Draft assets need restricted delivery; a private database row cannot hide a publicly accessible URL. Signed previews and deliberate publication delivery must support the chosen Cloudinary delivery configuration.
- Lock asset state before deletion, block references while deleting, verify all article/body/gallery/SEO/author/profile usage, perform provider deletion and finalize a retryable tombstone. Replacement uploads a new asset and swaps references atomically.
- Responsive versioned images use a small width set, automatic format/quality and stable aspect ratios. Video thumbnails precede playback; long video alternatives use validated YouTube embeds.

Verify a real authorized image and video upload, preview and metadata readback once staff access exists. Provider configuration failures must not be presented as successful uploads.

## 3. Staff authentication

Build /admin/login, /admin/forgot-password, /admin/reset-password and protected /admin/profile; retain persistent Supabase sessions and no public staff registration.

- Email/password sign-in, recovery completion, logout, inactive-user rejection, unauthorized states and role-aware navigation.
- Public recovery page handles the valid recovery session and updates the password; expired links have a clear retry path.
- Preserve existing CSRF/error middleware; add bearer attachment for protected server functions and a single identity-change subscription with cache clearing on logout.
- First super-admin: documented owner-only creation in Supabase Auth, followed by an explicit approved identity assignment through a narrowly scoped migration or trusted bootstrap. No automatic first-user privileges or hardcoded passwords.
- External Supabase email provider, signup restrictions and redirect allowlists require dashboard verification; do not claim these are configured from source code alone.

## 4. Professional editorial CMS

Create a restrained red/charcoal editorial workspace distinct from the public newspaper, using existing controls and semantic tokens. Provide collapsible desktop/mobile sidebar, top bar, pagination, search/filter tables, confirmations, notifications, skeletons, empty/error states and accessible forms.

Actual-data screens:

- Dashboard: publication states, taxonomy/media totals, aggregate views, recent articles, editorial activity and permitted quick actions.
- Articles: list, create, edit and private preview at the requested /admin/articles paths; ownership and status filters.
- Maintained React rich-text editor: headings, paragraphs, emphasis, underline, lists, quotes, safe hyperlinks, inline media, captions and credits. Persist validated structured content and render safely without executable HTML.
- Editor fields: language, headline, subtitle, slug, excerpt, taxonomy, author, featured image, SEO/social image and publication timestamps. Draft/review/publish/schedule/archive/delete operations honor server and database permissions. Warn on unsaved changes and require deliberate publication confirmation.
- Translation workflow: explicitly create/link a real translation, display each version's status and navigate between versions. Never fabricate article translations.
- Categories, tags and authors: complete CRUD, active states, bilingual fields, avatar selection and relationship-safe deletion.
- Media library: image/video search, filters, uploads, previews, URL copy, technical metadata, editorial metadata, replacement and reference-aware deletion.
- Breaking news: bilingual text, safe URL, active/order and start/expiry controls.
- Contact inbox: search, detail, read/resolved state and confirmed deletion, private to authorized staff.
- Staff: authorized creation/invitation, role assignment, activation and details; password setup via recovery/invitation rather than logging temporary credentials.
- Analytics: date-range daily totals, most-read articles, category popularity and publication activity from bounded aggregate queries.
- Settings: bilingual publication identity, logo/favicon media, contact/social links, default language, SEO and footer fields; protected administrative writes and safe public output.

## 5. Reliable scheduling

Use one SQL-only PostgreSQL scheduled publication task, not an HTTP callback or paid scheduler. It transitions bounded batches of due scheduled articles to published, enforcing database publication/media validation and recording audits.

Target hourly execution: 24 runs daily, with up to one-hour publication delay. Show this limitation before editors schedule. If tighter timing is required, evaluate a more frequent cadence explicitly against database usage. Supabase inactivity pauses and outages delay jobs; resume catches up due items. Verify pg_cron availability and actual transition results; timestamps alone do not publish articles.

## 6. Public website cutover

Keep the current visual design and route structure. Change content through the existing data-helper boundary, not raw arrays in components.

- Add bounded query-backed homepage, categories/latest, article details, search, trending, authors, galleries, videos and breaking ticker.
- Language-specific slugs need a validated article-content-language query parameter while preserving /article/$slug. Interface language remains independent. Draft translations never leak through fallback.
- Real empty/error states when no published content exists. Demo fallback is an explicit development option, disabled for production; no invented seed reporting.
- Safe article rendering, responsive Cloudinary delivery, lazy loading except lead images and accurate sharing metadata on each content route.
- Settings update visible identity/contact/footer fields without exposing administrative settings.
- Public, time-aware caching only for anonymous data; staff/private responses remain no-store. Invalidate affected queries after mutations.

## Technical approach

Keep the existing TanStack Start router rather than install React Router; preserve React 19, TypeScript, Tailwind v4 and shadcn. App-internal logic uses authenticated TanStack server functions; external HTTP callers use authenticated server routes. No Supabase Edge Functions or Storage for publication media.

Separate browser-safe validation/permissions, server-only provider helpers, typed server functions and small CMS features. Use caller-scoped Supabase for ordinary authorization and reads; privileged clients load only after verifying caller permissions. Use Web Crypto/fetch-compatible provider code. Install a maintained free rich-text editor only after checking SSR compatibility.

Vercel/Netlify portability requires an appropriate deployment adapter and real host verification; do not promise those deployments merely from local success.

## Verification and completion report

Keep concrete regression tests for role permissions, ownership, status/time transitions, translation isolation, safe content, media limits/tampering and reference deletion. Run existing routing/language tests and new tests, inspect automatic compilation, and exercise public/admin screens at desktop and mobile sizes.

Verify real signed-in create → edit → review → publish → public readback, plus image/video uploads and schedule transitions. External Supabase managed session injection is unavailable; authenticated browser verification may require an owner-run test or an explicitly supported test-account mechanism. Do not ask for passwords in chat or claim signed-in verification from signed-out screens.

Deliver a detailed report distinguishing fully verified, implemented-but-unverified, partial, blocked and remaining items, including files, migrations, external setup, test failures, limits and resource risks. Quota monitoring uses available metrics/manual dashboards; retention cleanup requires approved policy values. Nothing is marked operational merely because its screen renders.
