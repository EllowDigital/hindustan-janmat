# Phase 2 and Phase 3

- [x] Audit existing routes, shared layout, content helpers, connection, live tables, privileges and provider limits.
- [x] Confirm staff profiles are required; retain existing profile and separate trusted-role tables.
- [x] Confirm all 16 live tables have RLS; private contacts/audits and direct role/activation restrictions exist.
- [ ] Reconcile repository migration history with the live database without replaying or deleting historical migrations.
- [ ] Complete database security, atomic editorial/media workflows, scheduling and regression tests.
- [ ] Implement and verify signed Cloudinary image/video uploads, finalization, replacement and deletion.
- [ ] Build staff login, recovery, active-role authorization and documented first-super-admin bootstrap.
- [ ] Build actual-data dashboard, article editor, bilingual publication workflow and previews.
- [ ] Build taxonomy, authors, media, breaking news, contact inbox, staff, analytics and settings management.
- [ ] Integrate public pages through content helpers; production empty states, no fake news fallback.
- [ ] Verify role matrix, provider flows, CMS publishing, public visibility and mobile layouts; deliver detailed report.

External verification dependency: no staff accounts currently exist. The first super-admin must be an explicitly approved account. Hosted Auth configuration, Cloudinary upload presets and deployment adapters need verification before production readiness can be claimed.
