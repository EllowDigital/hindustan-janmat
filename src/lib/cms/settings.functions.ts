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
    const { data: rows, error } = await context.supabase
      .from("article_view_stats")
      .select("article_id,view_date,view_count")
      .gte("view_date", data.from)
      .lte("view_date", data.to)
      .order("view_date", { ascending: false })
      .limit(1000);
    if (error) throw new Error("Analytics could not be loaded.");
    const daily: Record<string, number> = {};
    const totals: Record<string, number> = {};
    for (const row of rows) {
      daily[row.view_date] = (daily[row.view_date] ?? 0) + row.view_count;
      totals[row.article_id] = (totals[row.article_id] ?? 0) + row.view_count;
    }
    const ids = Object.keys(totals)
      .sort((a, b) => (totals[b] ?? 0) - (totals[a] ?? 0))
      .slice(0, 20);
    const articles = ids.length
      ? await context.supabase.from("articles").select("id,title,category_id").in("id", ids)
      : { data: [], error: null };
    return {
      daily: Object.entries(daily).map(([date, views]) => ({ date, views })),
      top: (articles.data ?? [])
        .map((a) => ({ ...a, views: totals[a.id] ?? 0 }))
        .sort((a, b) => b.views - a.views),
      truncated: rows.length === 1000,
    };
  });
