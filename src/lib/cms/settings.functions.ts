import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireStaff } from "./staff.server";
export const publicationSchema = z.object({
  name_hi: z.string().min(1).max(200),
  name_en: z.string().min(1).max(200),
  tagline: z.string().max(300),
  contact_email: z.union([z.string().email(), z.literal("")]),
  contact_phone: z.string().max(50),
  address: z.string().max(1000),
  default_language: z.enum(["hi", "en"]),
  seo_description: z.string().max(500),
  footer: z.string().max(2000),
});
export const getSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireStaff(context.supabase, context.userId, true);
    const { data, error } = await context.supabase
      .from("site_settings")
      .select("setting_value")
      .eq("setting_key", "publication")
      .maybeSingle();
    if (error) throw new Error("Settings unavailable.");
    return publicationSchema.parse(
      data?.setting_value ?? {
        name_hi: "हिन्दुस्तान जनमत",
        name_en: "HINDUSTAN JANMAT",
        tagline: "Your News. Your Voice. Your Nation.",
        contact_email: "",
        contact_phone: "",
        address: "",
        default_language: "hi",
        seo_description: "",
        footer: "",
      },
    );
  });
export const saveSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(publicationSchema)
  .handler(async ({ context, data }) => {
    await requireStaff(context.supabase, context.userId, true);
    const { error } = await context.supabase
      .from("site_settings")
      .upsert({ setting_key: "publication", setting_value: data }, { onConflict: "setting_key" });
    if (error) throw new Error("Settings could not be saved.");
    return { ok: true };
  });
export const analyticsData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ from: z.string().date(), to: z.string().date() }))
  .handler(async ({ context, data }) => {
    const role = await requireStaff(context.supabase, context.userId);
    if (role === "journalist") throw new Error("Editorial permission required.");
    if (
      new Date(data.to).getTime() - new Date(data.from).getTime() > 90 * 86400000 ||
      data.to < data.from
    )
      throw new Error("Choose a date range of up to 90 days.");
    const { data: report, error } = await context.supabase.rpc("editorial_analytics", {
      _from: data.from,
      _to: data.to,
    });
    if (error) throw new Error("Analytics could not be loaded.");
    return z
      .object({
        daily: z.array(z.object({ date: z.string(), views: z.number() })),
        top: z.array(
          z.object({
            id: z.string(),
            title: z.string(),
            category_id: z.string(),
            views: z.number(),
          }),
        ),
        categories: z.array(
          z.object({ id: z.string(), name_hi: z.string(), name_en: z.string(), views: z.number() }),
        ),
        publication: z.array(z.object({ date: z.string(), articles: z.number() })),
      })
      .parse(report);
  });
