# Staff invitations and password recovery

The CMS uses the existing external Supabase Auth project. No shared passwords,
public registration, or replacement authentication service is introduced.

## Staff management

- Super Admins can invite Journalists, Editors, Admins, and Super Admins.
- Admins can invite and manage Journalists and Editors only. Nobody can change
  their own role. The database still protects the last active Super Admin.
- Each staff row has a password-reset email action for authorized administrators.
  This also lets an already-created invited account request a fresh password link
  without attempting to create the same account again.
- Repeat email actions have a 60-second UI cooldown; Supabase also enforces its
  own sending limits. The UI cooldown is not a server-side abuse guarantee.
- Invitation profile or access failures are reported as partial setup, never
  falsely reported as successful activation.

## External Supabase settings required

In the connected Supabase dashboard:

1. **Authentication → URL Configuration**: allow these exact reset destinations:
   - `https://id-preview--77393685-6d09-45be-b44a-18a85d8b0dd8.lovable.app/admin/reset-password`
   - `https://hindustan-janmat-newsroom.lovable.app/admin/reset-password`
     Set Site URL to the production origin once published.
2. **Authentication → Sign In / Providers → Email**: enable email/password sign-in
   and set **Email OTP Expiration** to **86400 seconds (24 hours)** if longer-lived
   invitation and recovery links are desired. This shared setting affects other
   email OTP flows too; longer validity increases the exposure of a leaked link.
   Keep existing confirmation requirements and secure email delivery enabled.
3. Keep email templates' Supabase confirmation URLs intact; do not replace them
   with a bare password-page URL, which has no verified token.
4. Keep session persistence and token refresh enabled. A persisted session does
   not override provider revocation, inactivity restrictions, or staff access.

The email expiry and hosted redirect settings have **not** been changed or
verified by this update; external Auth management is unavailable here.

## Password page

Supports verified invitation/recovery sessions, token-hash callbacks and PKCE
callbacks. It checks the Auth user before enabling a password update, removes
callback secrets from the address bar after verification, offers a replacement
email link when a callback fails, and enforces matching passwords of at least
12 characters. A normal signed-in password change collects the current password.
An accepted password email leaves the staff member signed in and opens the CMS
only after active staff authorization succeeds.

The browser stores only a short-lived password-email intent marker, not a token
or a password. Supabase validates the password operation independently.

Real email delivery, inbox acceptance, role-specific invitation and signed-in
CMS readback still need an owner-driven check. Automated mock tests are not proof
of those external provider workflows.
