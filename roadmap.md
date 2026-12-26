# Uploaded CMS fixes and enhancements

- [x] Fix offset publication timestamps when updating articles; keep concurrency tokens unchanged, add friendly validation and repeated-save protection. Regression tests cover editor updates, schedules and offset dates.
- [x] Review all article-save actions, breaking-news date editing, private preview, public story/card dates, database save/validation and scheduled publication. Apply the shared offset validator to breaking-news timestamps; no existing records or database settings changed.
- [ ] Complete the next enhancement group — waiting for the owner’s priority selection (categories/coverage, numeric IDs/sharing, publishing, or media).
- [ ] Verify an actual signed-in article update — the external Supabase session cannot be minted here; requires the owner’s private sign-in.

# Professional CMS newsroom refinement

- [x] Refine the persistent workspace, dashboard hierarchy and daily workflow shortcuts.
- [x] Add URL-backed article filters; improve record forms, confirmations, pending feedback and error recovery.
- [x] Unify media, staff, settings and analytics presentation; preserve existing authorization and publication rules.
- [x] Format editable files; 73 tests passed, latest build OK, and protected redirects, sign-in, recovery and homepage checked at 320, 390, 768, 1024 and 1280px. Fixed first-load progress/redirect hydration mismatches.
- [ ] Verify real signed-in dashboard, article filters, record mutations, settings and section navigation — external Supabase session minting is unavailable here; isolated fixture browser checks did not complete and are not authenticated verification.

# Supabase staff invitations and password recovery

- [x] Simplify role-aware invitations, duplicate submission handling, and reset-email actions for existing staff.
- [x] Repair invitation/recovery callback handling, expired-link states, password visibility and resend cooldowns.
- [x] 65 tests passed; phone/desktop sign-in and expired-link checks passed; build OK.
- [ ] Set 24-hour email-link expiry and redirect URLs in Supabase; verify real inbox invitation/reset — signed-in checks unavailable here.

# Audit log cleanup

- [x] Add admin-only Clear logs in Website settings with count, irreversible-deletion confirmation and scoped audit cleanup.
- [x] 54 tests passed, including admin/editor/journalist/inactive authorization and audit-only deletion; latest automatic build OK.
- [ ] Verify real signed-in cleanup — external Supabase session minting is unavailable.

# Real-category publication navigation

- [x] Replace sample category links in header, mobile menu and footer with active CMS categories; removed template category catalogue and reject deleted section URLs.
- [x] Refine the masthead and homepage hierarchy without invented stories; avoid repeating lead stories in the Latest grid.
- [x] Pass 49 tests; verify saved Crime category, Latest, drawer dismissal and language switching at 320, 390, 768 and 1440px; removed National template URL shows 404. Latest automatic build OK. No published stories currently available for populated-homepage visual checks.

# CMS polish and smooth navigation

- [x] Keep the workspace mounted between sections; seed access after the live guard, cache short-lived reads, debounce searches and preserve lists during refresh.
- [x] Polish tablet drawer, touch controls, editor toolbar/save actions, media, lists and dashboard layouts; add unsaved-article navigation confirmation.
- [x] Pass 46 regression tests and 20 public/sign-in/access checks at 320, 390, 768, 1024 and 1440px; latest automatic build OK.
- [ ] Verify real signed-in section switching, editor and media layouts — external Supabase session minting is unavailable; public checks and mocked list tests are not authenticated verification.

# CMS responsiveness and loading screens

- [x] Add branded splash, navigation progress and public/staff loading placeholders.
- [x] Reduce nested CMS spacing and stack record rows and date inputs on mobile.
- [x] Verify splash dismissal and public/sign-in layouts at 411px, 768px and 1280px; 43 regression tests passed, no runtime errors, and no-JavaScript splash fallback checked.
- [ ] Verify authenticated CMS layouts with real staff data — blocked by external Supabase session minting being unavailable.

# Project organization

- [x] Audit imports and remove unused template files and dependencies without changing publication or CMS behavior.
- [x] Replace the outdated project brief with current setup and folder documentation; exclude local caches from formatting.
- [x] Run regression tests and desktop/mobile public and sign-in checks.

# Phase 2 and Phase 3

- [x] Restore and verify both Cloudinary presets; add daily aggregate editorial/contact/search counters, indexed full-site search and 12-story pagination, editor-controlled bilingual AI SEO; 42 tests passed, real published search verified and AI generation checked.
- [ ] Verify signed-in SEO apply/save, analytics screen and CMS upload — blocked by externally managed Supabase session minting being unavailable.

- [x] Renew audit; implement atomic finalization, provider enforcement, media pickers/metadata, translation drafts, structured public rendering, contact form, aggregate analytics and branding; verify 32 assertions, public contact readback and 21 responsive page checks; update report.
- [ ] Complete authenticated media/editorial/role-matrix verification — blocked by external Supabase session minting being unavailable.
- [ ] Finish readership-based trending, author/gallery/video workflows, author photos, replacement and full SEO defaults — implementation remains unfinished; see report.

- [x] Add owner-email-restricted, serialized first-admin invitation and private password setup; verify unauthorized setup and missing-link rejection on desktop/mobile (14 tests passed).
- [x] Configure FIRST_ADMIN_EMAIL, send the approved testing Super Admin invitation, and verify active profile, trusted role and completed bootstrap.
- [ ] Verify invitation inbox receipt, private password completion and authenticated CMS sign-in — waits on the owner opening their private email link.

- [x] Audit existing routes, shared layout, content helpers, connection, live tables, privileges and provider limits.
- [x] Confirm staff profiles are required; retain existing profile and separate trusted-role tables.
- [x] Confirm all 16 live tables have RLS; private contacts/audits and direct role/activation restrictions exist.
- [x] Implement active staff guards, editorial forms, private previews, staff/profile/settings/analytics screens and bounded public publication reads.
- [x] Verify 18 tests, public empty states, signed-out staff redirect and mobile sign-in; record status in docs/phase-2-3-status.md.
- [x] Recheck the requested destinations on desktop and phone: 64 page checks, search/language/recovery follow-through; fix search control overflow and use published records for suggestions.
- [ ] Reconcile repository migration history with the live database without replaying or deleting historical migrations.
- [ ] Complete database security, atomic editorial/media workflows, scheduling and regression tests.
- [ ] Implement and verify signed Cloudinary image/video uploads, finalization, replacement and deletion.
- [ ] Build staff login, recovery, active-role authorization and documented first-super-admin bootstrap.
- [ ] Build actual-data dashboard, article editor, bilingual publication workflow and previews.
- [ ] Build taxonomy, authors, media, breaking news, contact inbox, staff, analytics and settings management.
- [ ] Integrate public pages through content helpers; production empty states, no fake news fallback.
- [ ] Verify role matrix, provider flows, CMS publishing, public visibility and mobile layouts; deliver detailed report.

External verification dependency: the explicitly approved first testing Super Admin is active and its invitation was accepted by Supabase. Inbox receipt, private password completion, hosted Auth redirect configuration, deployment adapters and full authenticated Cloudinary/CMS workflows need verification before production readiness can be claimed.

Scheduling is deliberately paused. Remaining unchecked work is not complete; see the status report for implementation gaps and external verification dependencies.

## Real-news public pages

- [x] Remove bundled sample reporting and gallery fallbacks; render homepage sections from active CMS categories and hide empty story panels.
- [x] Verify public homepage, section and missing article on desktop/mobile; 10 publication tests passed.
- [x] Use staff-written CMS articles only, as confirmed by the owner; keep pages empty until staff publish.

## Homepage and permanent sharing

- [x] Add permanent article-id links and sharing for story cards, articles, sections and media stories.
- [x] Refresh the homepage with a lead story, supporting stories, updates rail and real category sections.
- [x] Check story allocation and share links; keep the live homepage empty until staff publish.
- [ ] Verify a real published article's permanent link after a headline/slug edit — waits on a published staff article.
