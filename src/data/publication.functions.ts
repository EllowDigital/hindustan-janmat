import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";
import type { Article } from "./news";
import { isCategorySlug } from "./news";
export const getPublication = createServerFn({ method: "GET" }).handler(async () => {
  const url = process.env["SUPABASE_URL"];
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? process.env["SUPABASE_ANON_KEY"];
  if (!url || !key) throw new Error("Publication connection is unavailable.");
  const db = createClient<Database>(url, key, {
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
  const [articles, categories, authors, breaking] = await Promise.all([
    db
      .from("articles")
      .select(
        "id,slug,language,title,subtitle,excerpt,content,category_id,author_id,featured_media_id,translation_group_id,published_at,is_featured,is_breaking,seo_title,seo_description",
      )
      .eq("status", "published")
      .lte("published_at", new Date().toISOString())
      .order("published_at", { ascending: false })
      .limit(100),
    db.from("categories").select("id,slug,name_hi,name_en").eq("is_active", true).limit(200),
    db.from("authors").select("id,name_hi,name_en").eq("is_active", true).limit(200),
    db
      .from("breaking_news")
      .select("id,text_hi,text_en,link,starts_at,expires_at,display_order")
      .eq("is_active", true)
      .lte("starts_at", new Date().toISOString())
      .order("display_order")
      .limit(20),
  ]);
  if (articles.error || categories.error || authors.error || breaking.error)
    throw new Error("Published news could not be loaded.");
  const ids = articles.data.flatMap((a) => (a.featured_media_id ? [a.featured_media_id] : []));
  const media = ids.length
    ? await db
        .from("media_assets")
        .select("id,secure_url,alt_text_hi,alt_text_en,resource_type,duration")
        .in("id", ids)
    : { data: [], error: null };
  if (media.error) throw new Error("Publication media unavailable.");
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
    if (!category || !isCategorySlug(category.slug) || !a.published_at) return [];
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
      image: image?.secure_url ?? "",
      imageAlt: (a.language === "hi" ? image?.alt_text_hi : image?.alt_text_en) ?? "",
      author: (a.language === "hi" ? author?.name_hi : author?.name_en) ?? "",
      location: "",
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
        [opposite.lang]: { title: opposite.title, excerpt: opposite.excerpt, body: opposite.body },
      };
  }
  return {
    articles: rows,
    breaking: breaking.data.filter(
      (x) => !x.expires_at || new Date(x.expires_at).getTime() > Date.now(),
    ),
    truncated: articles.data.length === 100,
  };
});
