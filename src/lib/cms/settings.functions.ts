import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireStaff } from "./staff.server";
import { publicationSchema } from "../publication-settings";
export { publicationSchema } from "../publication-settings";
export const getSettings = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireStaff(context.supabase, context.userId, true);
    const { data, error } = await context.supabase
      .from("site_settings")
      .select("setting_value,logo_media_id,favicon_media_id")
      .eq("setting_key", "publication")
      .maybeSingle();
    if (error) throw new Error("Settings unavailable.");
    return publicationSchema.parse(
      data?.setting_value
        ? {
            ...(data.setting_value as Record<string, unknown>),
            logo_media_id: data.logo_media_id,
            favicon_media_id: data.favicon_media_id,
          }
        : {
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
    const { logo_media_id, favicon_media_id, ...settings } = data;
    const { error } = await context.supabase
      .from("site_settings")
      .upsert(
        { setting_key: "publication", setting_value: settings, logo_media_id, favicon_media_id },
        { onConflict: "setting_key" },
      );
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
    const { data: activity, error: activityError } = await context.supabase.rpc(
      "editorial_activity",
      { _from: data.from, _to: data.to },
    );
    if (activityError) throw new Error("Activity analytics could not be loaded.");
    const totals = z.array(z.object({ activity: z.string(), count: z.number() })).parse(activity);
    const parsed = z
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
    return { ...parsed, activity: totals };
  });
