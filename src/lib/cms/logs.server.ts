import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import { requireStaff } from "./staff.server";

/** Authorization happens before privileged access; only audit history is eligible. */
export async function clearAuditHistory(
  client: SupabaseClient<Database>,
  userId: string,
  getAdmin: () => Promise<SupabaseClient<Database>>,
) {
  await requireStaff(client, userId, true);
  const cutoff = new Date().toISOString();
  const admin = await getAdmin();
  const { error, count } = await admin
    .from("audit_logs")
    .delete({ count: "exact" })
    .lte("created_at", cutoff);
  if (error) throw new Error("Logs could not be cleared. Please try again.");
  return { deleted: count ?? 0 };
}
