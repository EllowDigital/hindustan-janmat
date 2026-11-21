# Phase 2 and Phase 3

- [ ] Renew Phase 2/3 audit; complete atomic media finalization, provider upload enforcement, media selection/inspection, translation workflow and publication-safe delivery, then verify and refresh the completion report.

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

External verification dependency: the explicitly approved first testing Super Admin is active and its invitation was accepted by Supabase. Inbox receipt, private password completion, hosted Auth redirect configuration, Cloudinary upload presets and deployment adapters need verification before production readiness can be claimed.

Scheduling is deliberately paused. Remaining unchecked work is not complete; see the status report for implementation gaps and external verification dependencies.
