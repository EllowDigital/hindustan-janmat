import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { Article } from "./news";
import { publicationSchema } from "@/lib/publication-settings";
import { mediaDeliveryUrl } from "@/lib/cms/cloudinary.server";
import type { ArticleNode } from "@/lib/cms/content";
/** Anonymous, session-less client: public reads only see what row-level security allows. */
function publicDb() {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["SUPABASE_ANON_KEY"];
  if (!url || !key) throw new Error("Publication connection is unavailable.");
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: (input, init) => {
        const headers = new Headers(init?.headers);
        if (key.startsWith("sb_") && headers.get("Authorization") === `Bearer ${key}`)
          headers.delete("Authorization");
        headers.set("apikey", key);
        return fetch(input, { ...init, headers });
      },
    },
  });
}
/** Resolves a permanent story id to its current public address, or null when it is not published. */
export async function resolvePublishedId(id: string) {
  const found = await publicDb()
    .from("articles")
    .select("slug,language")
    .eq("id", id)
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .maybeSingle();
  if (found.error) throw new Error("Published news could not be loaded.");
  return found.data
    ? {
        slug: found.data.slug,
        lang: found.data.language === "en" ? ("en" as const) : ("hi" as const),
      }
    : null;
}
export async function readPublication(
  filter: {
    slug?: string;
    lang?: "hi" | "en";
    group?: string;
    state?: string;
    city?: string;
    q?: string;
    category?: string;
    page?: number;
    pageSize?: number;
  } = {},
) {
  const db = publicDb();
  const pageSize = filter.pageSize ?? 100;
  const from = ((filter.page ?? 1) - 1) * pageSize;
  let categoryId: string | null = null;
  if (filter.category && filter.category !== "latest") {
    const found = await db
      .from("categories")
      .select("id")
      .eq("slug", filter.category)
      .eq("is_active", true)
      .maybeSingle();
    if (found.error) throw new Error("Published news could not be loaded.");
    if (!found.data)
      return {
        articles: [],
        categories: [],
        settings: null,
        breaking: [],
        truncated: false,
        total: 0,
      };
    categoryId = found.data.id;
  }
  let articleQuery = db
    .from("articles")
    .select(
      "id,slug,language,title,subtitle,excerpt,content,category_id,author_id,featured_media_id,social_media_id,translation_group_id,location_state,location_city,published_at,is_featured,is_breaking,seo_title,seo_description",
      { count: "exact" },
    )
    .eq("status", "published")
    .lte("published_at", new Date().toISOString())
    .order("published_at", { ascending: false })
    .order("id", { ascending: false })
    .range(from, from + pageSize - 1);
  if (filter.slug) articleQuery = articleQuery.eq("slug", filter.slug);
  if (filter.lang) articleQuery = articleQuery.eq("language", filter.lang);
  if (filter.group) articleQuery = articleQuery.eq("translation_group_id", filter.group);
  if (filter.state) articleQuery = articleQuery.eq("location_state", filter.state);
  if (filter.city) articleQuery = articleQuery.eq("location_city", filter.city);
  if (categoryId) articleQuery = articleQuery.eq("category_id", categoryId);
  if (filter.q?.trim())
    articleQuery = articleQuery.textSearch("search_vector", filter.q.trim(), {
      config: "simple",
      type: "plain",
    });
  const [initialArticles, categories, authors, breaking, settings] = await Promise.all([
    articleQuery,
    db.from("categories").select("id,slug,name_hi,name_en").eq("is_active", true).limit(200),
    db.from("authors").select("id,name_hi,name_en").eq("is_active", true).limit(200),
    db
      .from("breaking_news")
      .select("id,text_hi,text_en,link,starts_at,expires_at,display_order")
      .eq("is_active", true)
      .lte("starts_at", new Date().toISOString())
      .order("display_order")
      .limit(20),
    db
      .from("site_settings")
      .select("setting_value,logo_media_id,favicon_media_id")
      .eq("setting_key", "publication")
      .maybeSingle(),
  ]);
  let articles = initialArticles;
  if (initialArticles.error?.code === "PGRST103") {
    const first = await articleQuery.range(0, 0);
    if (first.error) throw new Error("Published news could not be loaded.");
    articles = { ...first, data: [] };
  }
  if (articles.error || categories.error || authors.error || breaking.error || settings.error)
    throw new Error("Published news could not be loaded.");
  const articleIds = articles.data.map((a) => a.id);
  const references = articleIds.length
    ? await db
        .from("article_media")
        .select("article_id,media_asset_id,purpose")
        .in("article_id", articleIds)
        .limit(1000)
    : { data: [], error: null };
  if (references.error) throw new Error("Article media unavailable.");
  const configuration = settings.data
    ? publicationSchema.safeParse({
        ...((settings.data.setting_value ?? {}) as Record<string, unknown>),
        logo_media_id: settings.data.logo_media_id,
        favicon_media_id: settings.data.favicon_media_id,
      })
    : null;
  const branding = configuration?.success ? configuration.data : null;
  const ids = [
    ...new Set([
      ...articles.data.flatMap((a) =>
        [a.featured_media_id, a.social_media_id].filter((id): id is string => Boolean(id)),
      ),
      ...(references.data ?? []).map((a) => a.media_asset_id),
      ...[branding?.logo_media_id, branding?.favicon_media_id].filter((id): id is string =>
        Boolean(id),
      ),
    ]),
  ];
  const media = ids.length
    ? await db
        .from("media_assets")
        .select(
          "id,secure_url,alt_text_hi,alt_text_en,caption_hi,caption_en,credit,resource_type,duration",
        )
        .in("id", ids)
        .limit(1000)
    : { data: [], error: null };
  if (media.error) throw new Error("Publication media unavailable.");
  const delivery = new Map(
    await Promise.all(
      (media.data ?? []).map(async (a) => [a.id, await mediaDeliveryUrl(a)] as const),
    ),
  );
  function normalized(node: unknown): ArticleNode {
    if (!node || typeof node !== "object") return { type: "paragraph" };
    const n = node as Record<string, unknown>;
    const result: ArticleNode = { type: String(n["type"] ?? "paragraph") };
    if (typeof n["text"] === "string") result.text = n["text"];
    const scalarAttrs = (attrs: unknown): Record<string, string | number | boolean | null> => {
      if (!attrs || typeof attrs !== "object" || Array.isArray(attrs)) return {};
      return Object.fromEntries(
        Object.entries(attrs).filter(
          (entry): entry is [string, string | number | boolean | null] =>
            entry[1] === null || ["string", "number", "boolean"].includes(typeof entry[1]),
        ),
      );
    };
    if (n["attrs"]) result.attrs = scalarAttrs(n["attrs"]);
    if (Array.isArray(n["marks"]))
      result.marks = n["marks"]
        .filter((mark) => mark && typeof mark === "object")
        .map((mark) => ({ type: String(mark.type), attrs: scalarAttrs(mark.attrs) }));
    if (n["type"] === "image") {
      const attrs = n["attrs"] as Record<string, unknown> | undefined;
      result.attrs = { ...scalarAttrs(attrs), src: delivery.get(String(attrs?.["mediaId"])) ?? "" };
    }
    if (Array.isArray(n["content"])) result.content = n["content"].map(normalized);
    return result;
  }
  function text(node: unknown): string {
    if (!node || typeof node !== "object") return "";
    const n = node as { text?: unknown; content?: unknown[] };
    return typeof n.text === "string"
      ? n.text
      : Array.isArray(n.content)
        ? n.content.map(text).join("")
        : "";
  }
  const rows: Article[] = articles.data.flatMap((a) => {
    const category = categories.data.find((c) => c.id === a.category_id);
    if (!category || !a.published_at) return [];
    const author = authors.data.find((x) => x.id === a.author_id);
    const image = media.data?.find((x) => x.id === a.featured_media_id);
    const content = a.content as { blocks?: unknown[] };
    const body = (content.blocks ?? []).map(text).filter(Boolean);
    const row: Article = {
      id: a.id,
      slug: a.slug,
      lang: a.language === "en" ? "en" : "hi",
      title: a.title,
      excerpt: a.excerpt ?? "",
      body,
      category: category.slug,
      tags: [category.slug],
      image: image ? (delivery.get(image.id) ?? "") : "",
      structuredBody: (content.blocks ?? []).map(normalized),
      imageCaption: (a.language === "hi" ? image?.caption_hi : image?.caption_en) ?? "",
      imageCredit: image?.credit ?? "",
      imageAlt: (a.language === "hi" ? image?.alt_text_hi : image?.alt_text_en) ?? "",
      author: (a.language === "hi" ? author?.name_hi : author?.name_en) ?? "",
      location: [a.location_city, a.location_state].filter(Boolean).join(", "),
      publishedAt: a.published_at,
      readMins: Math.max(1, Math.ceil(body.join(" ").length / 1000)),
      isFeatured: a.is_featured,
      isBreaking: a.is_breaking,
      views: 0,
      translationGroup: a.translation_group_id,
      seoTitle: a.seo_title ?? a.title,
      seoDescription: a.seo_description ?? a.excerpt ?? "",
    };
    return [row];
  });
  for (const a of rows) {
    const opposite = rows.find(
      (b) =>
        b.id !== a.id &&
        b.translationGroup &&
        b.translationGroup === a.translationGroup &&
        b.lang !== a.lang,
    );
    if (opposite)
      a.translations = {
        [opposite.lang]: {
          slug: opposite.slug,
          title: opposite.title,
          excerpt: opposite.excerpt,
          body: opposite.body,
          structuredBody: opposite.structuredBody ?? [],
        },
      };
  }
  return {
    articles: rows,
    categories: categories.data,
    settings: branding
      ? {
          ...branding,
          social_links: branding.social_links as Record<string, string>,
          logo_url: delivery.get(branding.logo_media_id ?? "") ?? "",
          favicon_url: delivery.get(branding.favicon_media_id ?? "") ?? "",
        }
      : null,
    breaking: breaking.data.filter(
      (x) => !x.expires_at || new Date(x.expires_at).getTime() > Date.now(),
    ),
    truncated: (articles.count ?? 0) > from + articles.data.length,
    total: articles.count ?? articles.data.length,
  };
}
