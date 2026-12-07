import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { requireStaff } from "./staff.server";
import type { Json } from "@/integrations/supabase/types";
import { validateContent } from "./content";
import { mediaDeliveryUrl } from "./cloudinary.server";

export const articleOptions = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireStaff(context.supabase, context.userId);
    const [categories, authors, tags] = await Promise.all([
      context.supabase
        .from("categories")
        .select("id,name_hi,name_en")
        .eq("is_active", true)
        .limit(200),
      context.supabase
        .from("authors")
        .select("id,name_hi,name_en")
        .eq("is_active", true)
        .limit(200),
      context.supabase.from("tags").select("id,name_hi,name_en").eq("is_active", true).limit(200),
    ]);
    if (categories.error || authors.error || tags.error)
      throw new Error("Article options could not be loaded.");
    return {
      categories: categories.data ?? [],
      authors: authors.data ?? [],
      tags: tags.data ?? [],
    };
  });
export const getEditorialArticle = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await requireStaff(context.supabase, context.userId);
    const { data: article, error } = await context.supabase
      .from("articles")
      .select("*")
      .eq("id", data.id)
      .maybeSingle();
    if (error || !article) throw new Error("Article unavailable.");
    const { data: tags } = await context.supabase
      .from("article_tags")
      .select("tag_id")
      .eq("article_id", data.id);
    const { data: translations, error: translationError } = await context.supabase
      .from("articles")
      .select("id,language,status,title")
      .eq("translation_group_id", article.translation_group_id)
      .neq("id", article.id)
      .limit(2);
    if (translationError) throw new Error("Translation status unavailable.");
    const { search_vector, ...dto } = article;
    void search_vector;
    return {
      article: dto,
      tags: tags?.map((t) => t.tag_id) ?? [],
      translations: translations ?? [],
    };
  });
const schema = z.object({
  id: z.string().uuid().nullable(),
  expected_updated_at: z.string().nullable(),
  translation_group_id: z.string().uuid().nullable(),
  language: z.enum(["hi", "en"]),
  title: z.string().trim().min(1).max(500),
  subtitle: z.string().max(500),
  slug: z.string().trim().min(1).max(300),
  excerpt: z.string().max(3000),
  content: z.object({
    version: z.literal(1),
    blocks: z.array(z.record(z.string(), z.unknown())).max(2000),
  }),
  category_id: z.string().uuid(),
  location_scope: z.enum(["none", "state", "city"]),
  location_state: z.string().trim().min(1).max(80).nullable(),
  location_city: z.string().trim().min(1).max(80).nullable(),
  author_id: z.string().uuid().nullable(),
  featured_media_id: z.string().uuid().nullable(),
  social_media_id: z.string().uuid().nullable(),
  status: z.enum(["draft", "in_review", "scheduled", "published", "archived"]),
  is_featured: z.boolean(),
  is_breaking: z.boolean(),
  seo_title: z.string().max(200),
  seo_description: z.string().max(500),
  scheduled_at: z.string().datetime().nullable(),
  published_at: z.string().datetime().nullable(),
  tags: z.array(z.string().uuid()).max(50),
  media: z.array(z.string().uuid()).max(100),
});
export const saveArticle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(schema)
  .handler(async ({ data, context }) => {
    const role = await requireStaff(context.supabase, context.userId);
    if (role === "journalist" && !["draft", "in_review"].includes(data.status))
      throw new Error("Journalists cannot publish or schedule.");
    if (
      data.status === "scheduled" &&
      (!data.scheduled_at || new Date(data.scheduled_at).getTime() <= Date.now())
    )
      throw new Error("Choose a future publication time.");
    if (data.location_scope !== "none" && !data.location_state)
      throw new Error("Choose a state for this location.");
    if (data.location_scope === "city" && !data.location_city)
      throw new Error("Choose or enter a city.");
    const { tags, media: ignoredMedia, ...article } = data;
    if (article.location_scope === "none") article.location_state = null;
    if (article.location_scope !== "city") article.location_city = null;
    const media = validateContent(article.content.blocks);
    void ignoredMedia;
    const referenced = [
      ...new Set(
        [...media, article.featured_media_id, article.social_media_id].filter((id): id is string =>
          Boolean(id),
        ),
      ),
    ];
    const { data: assets, error: mediaError } = referenced.length
      ? await context.supabase
          .from("media_assets")
          .select("id,secure_url,resource_type")
          .in("id", referenced)
          .eq("status", "ready")
      : { data: [], error: null };
    if (
      mediaError ||
      (assets ?? []).length !== referenced.length ||
      assets?.some((a) => a.resource_type !== "image")
    )
      throw new Error("Choose ready images from the media library.");
    function normalize(node: Record<string, unknown>): Record<string, unknown> {
      const attrs = node["attrs"] as Record<string, unknown> | undefined;
      const result = { ...node };
      if (node["type"] === "image")
        result["attrs"] = {
          ...attrs,
          src: assets?.find((a) => a.id === attrs?.["mediaId"])?.secure_url,
        };
      if (Array.isArray(node["content"])) result["content"] = node["content"].map(normalize);
      return result;
    }
    article.content.blocks = article.content.blocks.map(normalize);
    const { data: id, error } = await context.supabase.rpc("save_editorial_article", {
      _article: article as unknown as Json,
      _tags: tags,
      _media: media,
    });
    if (error)
      throw new Error(
        "Article could not be saved. Check permissions, unique slug and concurrent changes.",
      );
    return { id };
  });

export const createTranslation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data, context }) => {
    await requireStaff(context.supabase, context.userId);
    const { data: id, error } = await context.supabase.rpc("create_article_translation", {
      _source: data.id,
    });
    if (error || !id)
      throw new Error("Translation draft could not be created. Check for an existing translation.");
    return { id };
  });

export const editorialMedia = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ ids: z.array(z.string().uuid()).max(100) }))
  .handler(async ({ data, context }) => {
    await requireStaff(context.supabase, context.userId);
    if (!data.ids.length) return [];
    const { data: assets, error } = await context.supabase
      .from("media_assets")
      .select("id,secure_url,resource_type")
      .in("id", data.ids)
      .eq("status", "ready");
    if (error) throw new Error("Article images unavailable.");
    return Promise.all(assets.map(async (a) => ({ id: a.id, url: await mediaDeliveryUrl(a) })));
  });
