import type { Article, CategorySlug } from "@/data/news";
import { NewsCard } from "./NewsCard";
import { SectionHeader } from "./SectionHeader";

/** Lead story + supporting grid + headline list. */
export function CategorySection({
  title,
  slug,
  articles,
}: {
  title: string;
  slug?: CategorySlug;
  articles: Article[];
}) {
  if (articles.length === 0) return null;
  const lead = articles[0]!;
  const rest = articles.slice(1);
  const grid = rest.slice(0, 2);
  const list = rest.slice(2, 6);
  return (
    <section>
      <SectionHeader title={title} slug={slug} />
      <div className="grid gap-6 lg:grid-cols-12">
        <NewsCard article={lead} showExcerpt className="lg:col-span-5" />
        <div className="grid gap-6 sm:grid-cols-2 lg:col-span-4 lg:grid-cols-1">
          {grid.map((a) => (
            <NewsCard key={a.id} article={a} variant="compact" />
          ))}
        </div>
        {list.length > 0 && (
          <div className="lg:col-span-3 lg:border-l lg:border-border lg:pl-6">
            {list.map((a) => (
              <NewsCard key={a.id} article={a} variant="list" />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
