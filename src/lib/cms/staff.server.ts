import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { canAdminister, type StaffRole } from "./permissions";

export async function requireStaff(
  client: SupabaseClient<Database>,
  userId: string,
  adminOnly = false,
) {
  const [{ data: profile }, { data: assignment }] = await Promise.all([
    client.from("profiles").select("id,is_active").eq("id", userId).maybeSingle(),
    client.from("user_roles").select("role").eq("user_id", userId).maybeSingle(),
  ]);
  if (!profile?.is_active || !assignment || (adminOnly && !canAdminister(assignment.role)))
    throw new Error("You do not have permission for this action.");
  return assignment.role as StaffRole;
}
