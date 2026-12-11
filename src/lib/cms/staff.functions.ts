import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireStaff } from "./staff.server";
import { canAssignRole } from "./permissions";
import { authFailureMessage } from "./auth-recovery";
import { privatePasswordDestination } from "./bootstrap";
const role = z.enum(["journalist", "editor", "admin", "super_admin"]);
export const staffList = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireStaff(context.supabase, context.userId, true);
    const [profiles, roles] = await Promise.all([
      context.supabase
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(100),
      context.supabase.from("user_roles").select("user_id,role").limit(100),
    ]);
    if (profiles.error || roles.error) throw new Error("Staff could not be loaded.");
    return profiles.data.map((p) => ({
      ...p,
      role: roles.data.find((r) => r.user_id === p.id)?.role ?? null,
    }));
  });
export const changeStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), role, active: z.boolean() }))
  .handler(async ({ context, data }) => {
    const actor = await requireStaff(context.supabase, context.userId, true);
    const { data: target } = await context.supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", data.id)
      .maybeSingle();
    if (!canAssignRole(actor, target?.role ?? null, data.role, data.id === context.userId))
      throw new Error("You cannot assign this role.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("manage_staff_access", {
      _actor: context.userId,
      _target: data.id,
      _role: data.role,
      _active: data.active,
    });
    if (error)
      throw new Error("Access could not be changed. The last active Super Admin must remain.");
    return { ok: true };
  });
export const inviteStaff = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    z.object({
      email: z.string().trim().email().max(254),
      name: z.string().trim().min(1).max(200),
      role,
      redirect: z.string().url(),
    }),
  )
  .handler(async ({ context, data }) => {
    const actor = await requireStaff(context.supabase, context.userId, true);
    if (!canAssignRole(actor, null, data.role, false))
      throw new Error("This role cannot be assigned.");
    const { getRequest } = await import("@tanstack/react-start/server");
    const request = getRequest();
    if (
      new URL(data.redirect).origin !== new URL(request.url).origin ||
      new URL(data.redirect).pathname !== "/admin/reset-password"
    )
      throw new Error("Invalid invitation destination.");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: invited, error } = await supabaseAdmin.auth.admin.inviteUserByEmail(data.email, {
      redirectTo: data.redirect,
    });
    if (error || !invited.user)
      throw new Error(
        error
          ? authFailureMessage(error)
          : "Invitation could not be sent. Check Supabase email settings.",
      );
    const { data: savedProfile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .update({ full_name: data.name })
      .eq("id", invited.user.id)
      .select("id")
      .maybeSingle();
    if (profileError || !savedProfile)
      throw new Error(
        "Invitation sent, but the staff profile was not saved. An administrator must finish account setup before sending again.",
      );
    const { error: accessError } = await supabaseAdmin.rpc("manage_staff_access", {
      _actor: context.userId,
      _target: invited.user.id,
      _role: data.role,
      _active: true,
    });
    if (accessError)
      throw new Error("Account created without staff access. An administrator must assign access.");
    return { ok: true };
  });
export const sendStaffPasswordReset = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ context, data }) => {
    const actor = await requireStaff(context.supabase, context.userId, true);
    const [profile, assignment] = await Promise.all([
      context.supabase.from("profiles").select("email,is_active").eq("id", data.id).maybeSingle(),
      context.supabase.from("user_roles").select("role").eq("user_id", data.id).maybeSingle(),
    ]);
    if (
      profile.error ||
      assignment.error ||
      !profile.data?.is_active ||
      !profile.data.email ||
      !assignment.data ||
      !(
        data.id === context.userId ||
        canAssignRole(actor, assignment.data.role, assignment.data.role, false)
      )
    )
      throw new Error("You cannot send a password reset for this account.");
    const { getRequest, setResponseHeader } = await import("@tanstack/react-start/server");
    setResponseHeader("Cache-Control", "no-store");
    const { error } = await context.supabase.auth.resetPasswordForEmail(profile.data.email, {
      redirectTo: privatePasswordDestination(new URL(getRequest().url).origin),
    });
    if (error) throw new Error(authFailureMessage(error));
    return { ok: true };
  });
export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ name: z.string().min(1).max(200) }))
  .handler(async ({ context, data }) => {
    await requireStaff(context.supabase, context.userId);
    const { error } = await context.supabase
      .from("profiles")
      .update({ full_name: data.name })
      .eq("id", context.userId);
    if (error) throw new Error("Profile could not be saved.");
    return { ok: true };
  });
