# First administrator setup

## Owner setup

1. Explicitly choose the email receiving the first Super Admin invitation. Save it as the server-only `FIRST_ADMIN_EMAIL` configuration through Lovable Secrets. Never place passwords in configuration or chat.
2. In external Supabase Authentication, confirm email/password sign-in is enabled and email delivery is configured. Add the exact preview `/admin/reset-password` URL to Authentication → URL Configuration → Redirect URLs, and the published equivalent when available.
3. Open `/admin/setup`, enter that approved email, and send the invitation.
4. Open the email link, choose a password of at least 12 characters privately, then sign in at `/admin/login`. Invite additional staff through the CMS staff page after signing in.

The first account is named Testing Administrator and explicitly assigned Super Admin. It is a real persistent account, not a shared demo login. Remove or demote testing accounts after establishing another active Super Admin through the existing staff controls.

## Safeguards

- Without the configured email, setup fails closed. No first-visitor automatic promotion, generated shared password, or public staff registration.
- The server authorizes the configured email before loading privileged credentials. Credentials and invitation links are never returned to the browser or logged.
- Service-only database functions serialize setup with the same advisory lock as staff access changes. A private singleton records completion permanently. Existing roles close setup, including inactive roles.
- Retries are limited to once every ten minutes. The reservation is checked again during atomic activation; invited identity, profile activation, role assignment and completion are validated together.
- Invitation delivery is external to the database transaction. If email succeeds but activation fails, the inactive account must be inspected by the owner in Supabase; setup does not automatically delete accounts or grant access to a replacement identity. Repeated invitations to an existing account may be rejected by Supabase.
- Password updates use a verified recovery/invitation session. Supabase validates the invitation token; subsequent staff reads independently validate active roles server-side.

## Verification

14 focused tests passed. Browser checks passed for the login → setup link, unapproved-email rejection, missing invitation rejection, and 411px phone layout with no horizontal overflow. Database checks confirm anonymous setup reads and client execution of setup functions are denied; zero staff roles existed at verification.

The owner subsequently supplied the approved email, which was saved encrypted as FIRST_ADMIN_EMAIL. Supabase accepted the invitation with the preview password-page destination; database readback confirmed the active Super Admin profile and completed setup. Activation initially encountered an Auth table permission failure; a service-only SECURITY DEFINER function with an empty search path fixed the verification without granting general Auth table access. The original invitation was reused, not sent twice.

Pending: inbox receipt, private password completion, hosted redirect allowlist confirmation, and signed-in CMS readback. This external Supabase project does not provide a managed authenticated browser session, so authenticated end-to-end checks are not claimed. The provider reports an existing leaked-password-protection-disabled warning; this was not introduced by setup.
