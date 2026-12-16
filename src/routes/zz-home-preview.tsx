import { createFileRoute } from "@tanstack/react-router";
import { HomePage } from "@/components/news/HomePage";
import { publicationOptions } from "@/data/publication";

const cats = [
  { id: "c1", slug: "crime", name_hi: "अपराध", name_en: "Crime" },
  { id: "c2", slug: "politics", name_hi: "राजनीति", name_en: "Politics" },
  { id: "c3", slug: "sports", name_hi: "खेल", name_en: "Sports" },
];
const articles = Array.from({ length: 22 }, (_, i) => ({
  id: `a${i}`,
  slug: `a${i}`,
  lang: "hi" as const,
  title: `लखनऊ में विकास परियोजनाओं की समीक्षा बैठक, अधिकारियों को समय सीमा तय करने के निर्देश ${i}`,
  excerpt: "बैठक में सड़क, पेयजल और स्वास्थ्य सेवाओं से जुड़ी योजनाओं की प्रगति पर विस्तार से चर्चा हुई।",
  body: [],
  category: cats[i % 3]!.slug,
  tags: [],
  image: i % 4 === 3 ? "" : `https://picsum.photos/seed/hj${i}/800/500`,
  imageAlt: "",
  author: "संवाददाता",
  location: "लखनऊ, उत्तर प्रदेश",
  publishedAt: new Date(Date.UTC(2026, 11, 15, 10, 60 - i)).toISOString(),
  readMins: 3,
  views: 0,
  isFeatured: i % 5 === 0,
}));
export const Route = createFileRoute("/zz-home-preview")({
  validateSearch: (s: Record<string, unknown>): { n?: number } => ({ n: Number(s["n"]) || 22 }),
  loaderDeps: ({ search }) => search,
  loader: ({ context, deps }) => {
    for (const lang of ["hi", "en"] as const)
      context.queryClient.setQueryData(publicationOptions(lang).queryKey, {
        articles: articles.slice(0, deps.n),
        categories: cats,
        settings: null,
        breaking: [],
        truncated: false,
        total: deps.n ?? 0,
      });
    return null;
  },
  component: HomePage,
});
