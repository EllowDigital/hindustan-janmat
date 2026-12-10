import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireStaff } from "./staff.server";
import { clearAuditHistory } from "./logs.server";

export const getAuditLogCount = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireStaff(context.supabase, context.userId, true);
    const { count, error } = await context.supabase
      .from("audit_logs")
      .select("id", { count: "exact", head: true });
    if (error) throw new Error("Log count unavailable.");
    return { count: count ?? 0 };
  });

export const clearAuditLogs = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ confirmed: z.literal(true) }))
  .handler(async ({ context }) =>
    clearAuditHistory(context.supabase, context.userId, async () => {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      return supabaseAdmin;
    }),
  );
