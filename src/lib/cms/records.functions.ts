import { publicationTimestamp } from "./article-input";
import { createServerFn } from "@tanstack/react-start";
import { setResponseHeader } from "@tanstack/react-start/server";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireStaff } from "./staff.server";
import { applyArticleFilters } from "./listing";

export const recordTables = [
  "articles",
  "categories",
  "tags",
  "authors",
  "media_assets",
  "breaking_news",
  "contact_messages",
  "profiles",
  "audit_logs",
  "article_view_stats",
  "site_settings",
] as const;
export type RecordTable = (typeof recordTables)[number];
const listSchema = z.object({
  table: z.enum(recordTables),
  page: z.number().int().min(0).max(10000).default(0),
  q: z.string().max(120).default(""),
  status: z.enum(["", "draft", "in_review", "scheduled", "published", "archived"]).default(""),
  language: z.enum(["", "hi", "en"]).default(""),
});
export const listRecords = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .validator(listSchema)
  .handler(async ({ data, context }) => {
    setResponseHeader("Cache-Control", "no-store");
    await requireStaff(
      context.supabase,
      context.userId,
      ["profiles", "contact_messages", "site_settings", "audit_logs"].includes(data.table),
    );
    let query = context.supabase
      .from(data.table)
      .select("*", { count: "exact" })
      .order(
        data.table === "site_settings" || data.table === "articles" ? "updated_at" : "created_at",
        { ascending: false },
      )
      .order("id", { ascending: false })
      .range(data.page * 20, data.page * 20 + 19);
    if (data.table === "articles") query = applyArticleFilters(query, data);
    if (data.q) {
      const field =
        data.table === "articles"
          ? "title"
          : data.table === "media_assets"
            ? "cloudinary_public_id"
            : data.table === "contact_messages"
              ? "subject"
              : data.table === "profiles"
                ? "full_name"
                : data.table === "breaking_news"
                  ? "text_hi"
                  : data.table === "site_settings"
                    ? "setting_key"
                    : ["categories", "tags", "authors"].includes(data.table)
                      ? "name_hi"
                      : null;
      if (field) query = query.ilike(field, `%${data.q.replace(/[%_]/g, "")}%`);
    }
    const { data: rows, error, count } = await query;
    if (error) throw new Error("Records could not be loaded.");
    const safeRows = (rows ?? []).map((row) => {
      if ("search_vector" in row) {
        const { search_vector, ...dto } = row;
        void search_vector;
        return dto;
      }
      return row;
    });
    return { rows: safeRows, count: count ?? 0 };
  });
const common = {
  id: z
    .string()
    .uuid()
    .default(() => crypto.randomUUID()),
  name_hi: z.string().min(1).max(200),
  name_en: z.string().min(1).max(200),
  slug: z.string().min(1).max(300),
  is_active: z.boolean().default(true),
};
const category = z.object({
  ...common,
  description_hi: z.string().max(2000).nullable().default(null),
  description_en: z.string().max(2000).nullable().default(null),
  display_order: z.number().int().default(0),
});
const tag = z.object(common);
const author = z.object({
  ...common,
  bio_hi: z.string().max(5000).nullable().default(null),
  bio_en: z.string().max(5000).nullable().default(null),
  designation: z.string().max(200).nullable().default(null),
  avatar_media_id: z.string().uuid().nullable().default(null),
  profile_id: z.string().uuid().nullable().default(null),
});
const breaking = z.object({
  id: z
    .string()
    .uuid()
    .default(() => crypto.randomUUID()),
  text_hi: z.string().min(1).max(500),
  text_en: z.string().max(500).nullable().default(null),
  link: z
    .string()
    .max(2000)
    .nullable()
    .default(null)
    .refine(
      (v) => !v || /^\/(?!\/)/.test(v) || /^https:\/\//.test(v),
      "Use a website path or HTTPS URL",
    ),
  is_active: z.boolean(),
  display_order: z.number().int(),
  starts_at: publicationTimestamp,
  expires_at: publicationTimestamp.nullable(),
});
export const saveRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      table: z.enum(["categories", "tags", "authors", "breaking_news"]),
      record: z.record(z.string(), z.unknown()),
    }),
  )
  .handler(async ({ data, context }) => {
    const role = await requireStaff(context.supabase, context.userId);
    if (role === "journalist") throw new Error("Editorial permission required.");
    const result =
      data.table === "categories"
        ? await context.supabase
            .from("categories")
            .upsert(category.parse(data.record))
            .select("id")
            .single()
        : data.table === "tags"
          ? await context.supabase.from("tags").upsert(tag.parse(data.record)).select("id").single()
          : data.table === "authors"
            ? await context.supabase
                .from("authors")
                .upsert(author.parse(data.record))
                .select("id")
                .single()
            : await context.supabase
                .from("breaking_news")
                .upsert(breaking.parse(data.record))
                .select("id")
                .single();
    if (result.error)
      throw new Error("Could not save. Check unique slugs, dates and linked records.");
    return result.data;
  });
export const deleteRecord = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(
    z.object({
      table: z.enum([
        "articles",
        "categories",
        "tags",
        "authors",
        "breaking_news",
        "contact_messages",
      ]),
      id: z.string().uuid(),
    }),
  )
  .handler(async ({ data, context }) => {
    await requireStaff(
      context.supabase,
      context.userId,
      ["articles", "contact_messages"].includes(data.table),
    );
    const { error, data: deleted } = await context.supabase
      .from(data.table)
      .delete()
      .eq("id", data.id)
      .select("id");
    if (error || !deleted?.length)
      throw new Error(
        "This record could not be deleted. Check permissions and remove its references first.",
      );
    return { ok: true };
  });
export const updateContact = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .validator(z.object({ id: z.string().uuid(), status: z.enum(["read", "resolved", "spam"]) }))
  .handler(async ({ data, context }) => {
    await requireStaff(context.supabase, context.userId, true);
    const { error } = await context.supabase
      .from("contact_messages")
      .update({ status: data.status })
      .eq("id", data.id);
    if (error) throw new Error("Could not update message.");
    return { ok: true };
  });
export const dashboardData = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const role = await requireStaff(context.supabase, context.userId);
    setResponseHeader("Cache-Control", "no-store");
    const statuses = ["published", "draft", "in_review", "scheduled"] as const;
    const countsPromise = Promise.all(
      statuses.map(async (status) => {
        const { count, error } = await context.supabase
          .from("articles")
          .select("id", { count: "exact", head: true })
          .eq("status", status);
        if (error) throw new Error("Dashboard unavailable.");
        return { status, count: count ?? 0 };
      }),
    );
    const totalsPromise = Promise.all(
      (["categories", "authors", "media_assets"] as const).map(async (table) => {
        const { count, error } = await context.supabase
          .from(table)
          .select("id", { count: "exact", head: true });
        if (error) throw new Error("Dashboard unavailable.");
        return { table, count: count ?? 0 };
      }),
    );
    const recentPromise = context.supabase
      .from("articles")
      .select("id,title,status,language,updated_at")
      .order("updated_at", { ascending: false })
      .limit(8);
    const [counts, totals, recentResult, views, published, activity] = await Promise.all([
      countsPromise,
      totalsPromise,
      recentPromise,
      context.supabase.rpc("editorial_total_views"),
      context.supabase
        .from("articles")
        .select("id,title,language,published_at")
        .eq("status", "published")
        .order("published_at", { ascending: false })
        .limit(8),
      role === "admin" || role === "super_admin"
        ? context.supabase
            .from("audit_logs")
            .select("id,action,entity_type,created_at")
            .order("created_at", { ascending: false })
            .limit(8)
        : Promise.resolve({ data: [], error: null }),
    ]);
    if (recentResult.error || views.error || published.error || activity.error)
      throw new Error("Dashboard unavailable.");
    return {
      role,
      counts,
      totals,
      recent: recentResult.data ?? [],
      views: views.data ?? 0,
      published: published.data ?? [],
      activity: activity.data ?? [],
    };
  });
