import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { isBootstrapEmail, privatePasswordDestination } from "./bootstrap";

export const inviteFirstAdmin = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email: z.string().trim().email().max(254) }))
  .handler(async ({ data }) => {
    // Deployment configuration identifies the owner. No visitor can choose an admin identity.
    if (!isBootstrapEmail(data.email, process.env["FIRST_ADMIN_EMAIL"])) {
      throw new Error(
        "Setup is unavailable for this email. Ask the site owner to configure the first administrator.",
      );
    }
    const { getRequest, setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "no-store");
    const redirectTo = privatePasswordDestination(new URL(getRequest().url).origin);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: claim, error: claimError } = await supabaseAdmin.rpc("claim_staff_bootstrap");
    if (claimError || !claim)
      throw new Error(
        "Setup is closed or was requested recently. Wait ten minutes before retrying.",
      );
    const { data: invited, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
      redirectTo,
    });
    if (error || !invited.user)
      throw new Error(
        "Invitation could not be sent. Check Supabase email delivery and redirect settings before retrying.",
      );
    const { error: completionError } = await supabaseAdmin.rpc("complete_staff_bootstrap", {
      _claim: claim,
      _user: invited.user.id,
      _email: data.email,
    });
    if (completionError)
      throw new Error(
        "Invitation sent, but access is not activated. The site owner must finish setup in Supabase.",
      );
    return { ok: true };
  });
