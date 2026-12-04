/** Published-news models and query helpers. No sample reporting is bundled. */
import type { Lang, TranslationKey } from "@/lib/translations";
import type { ArticleNode } from "@/lib/cms/content";

export type CategorySlug =
  | "national"
  | "politics"
  | "uttar-pradesh"
  | "lucknow"
  | "kanpur"
  | "business"
  | "technology"
  | "education"
  | "sports"
  | "entertainment";

export type Category = { slug: CategorySlug; label: Record<Lang, string> };

export const categories: Record<CategorySlug, Category> = {
  national: { slug: "national", label: { hi: "देश", en: "National" } },
  politics: { slug: "politics", label: { hi: "राजनीति", en: "Politics" } },
  "uttar-pradesh": { slug: "uttar-pradesh", label: { hi: "उत्तर प्रदेश", en: "Uttar Pradesh" } },
  lucknow: { slug: "lucknow", label: { hi: "लखनऊ", en: "Lucknow" } },
  kanpur: { slug: "kanpur", label: { hi: "कानपुर", en: "Kanpur" } },
  business: { slug: "business", label: { hi: "व्यापार", en: "Business" } },
  technology: { slug: "technology", label: { hi: "तकनीक", en: "Technology" } },
  education: { slug: "education", label: { hi: "शिक्षा", en: "Education" } },
  sports: { slug: "sports", label: { hi: "खेल", en: "Sports" } },
  entertainment: { slug: "entertainment", label: { hi: "मनोरंजन", en: "Entertainment" } },
};

export type NavItem = { key: TranslationKey; slug: CategorySlug | "latest" | null };
export const navItems: NavItem[] = [
  { key: "nav_home", slug: null },
  { key: "nav_latest", slug: "latest" },
  { key: "nav_national", slug: "national" },
  { key: "nav_politics", slug: "politics" },
  { key: "nav_uttar_pradesh", slug: "uttar-pradesh" },
  { key: "nav_lucknow", slug: "lucknow" },
  { key: "nav_kanpur", slug: "kanpur" },
  { key: "nav_business", slug: "business" },
  { key: "nav_education", slug: "education" },
  { key: "nav_sports", slug: "sports" },
  { key: "nav_entertainment", slug: "entertainment" },
];

/**
 * Article content language is independent of interface language.
 * `translations` is reserved for future bilingual records.
 */
export type ArticleContent = {
  slug?: string;
  title: string;
  excerpt: string;
  body: string[];
  structuredBody?: ArticleNode[];
};
export type Article = ArticleContent & {
  translationGroup?: string;
  seoTitle?: string;
  seoDescription?: string;
  id: string;
  slug: string;
  lang: Lang;
  translations?: Partial<Record<Lang, ArticleContent>>;
  category: string;
  tags: string[];
  image: string;
  imageAlt: string;
  imageCaption?: string;
  imageCredit?: string;
  author: string;
  location: string;
  publishedAt: string; // ISO
  readMins: number;
  isBreaking?: boolean;
  isFeatured?: boolean;
  isVideo?: boolean;
  videoDuration?: string;
  views: number;
};

/** Return content in the preferred language when a translation exists, else the original. */
export function getContent(a: Article, preferred: Lang): ArticleContent & { lang: Lang } {
  if (a.lang === preferred) return { ...a, lang: a.lang };
  const tr = a.translations?.[preferred];
  return tr
    ? { ...tr, lang: preferred }
    : {
        title: a.title,
        excerpt: a.excerpt,
        body: a.body,
        ...(a.structuredBody ? { structuredBody: a.structuredBody } : {}),
        lang: a.lang,
      };
}

/** Helpers only use records supplied by the publication queries. */
const sorted = (source: Article[] = []) =>
  [...source].sort((x, y) => y.publishedAt.localeCompare(x.publishedAt));
export const getLatest = (limit = 8, source?: Article[]) =>
  sorted(source)
    .filter((x) => !x.isVideo)
    .slice(0, limit);
export const getBreaking = (source?: Article[]) => sorted(source).filter((x) => x.isBreaking);
export const getFeatured = (source?: Article[]) => sorted(source).filter((x) => x.isFeatured);
export const getVideos = (source?: Article[]) => sorted(source).filter((x) => x.isVideo);
export const getTrending = (limit = 6, source?: Article[]) =>
  sorted(source)
    .filter((x) => !x.isVideo)
    .sort((x, y) => y.views - x.views)
    .slice(0, limit);
export const getByCategory = (slug: string, limit?: number, source?: Article[]) => {
  const list = sorted(source).filter((x) => !x.isVideo && x.tags.includes(slug));
  return limit ? list.slice(0, limit) : list;
};
export const getBySlug = (slug: string, source?: Article[], language?: Lang) =>
  sorted(source).find((x) => x.slug === slug && (!language || x.lang === language));
export const isCategorySlug = (s: string): s is CategorySlug => s in categories;
export const searchArticles = (q: string, source?: Article[]) => {
  const term = q.trim().toLowerCase();
  if (!term) return [];
  return sorted(source).filter((x) =>
    [
      x.title,
      x.excerpt,
      x.location,
      x.author,
      isCategorySlug(x.category) ? categories[x.category].label.hi : x.category,
      isCategorySlug(x.category) ? categories[x.category].label.en : x.category,
    ].some((f) => f.toLowerCase().includes(term)),
  );
};

export function formatDate(iso: string, lang: Lang) {
  return new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  }).format(new Date(iso));
}
