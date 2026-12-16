import type { Article } from "@/data/news";
import { cn } from "@/lib/utils";
import { NewsCard } from "./NewsCard";
import { SectionHeader } from "./SectionHeader";

/** Lead story + supporting grid + headline list; columns adapt to how many stories exist. */
export function CategorySection({
  title,
  slug,
  articles,
}: {
  title: string;
  slug?: string;
  articles: Article[];
}) {
  const lead = articles[0];
  if (!lead) return null;
  const rest = articles.slice(1);
  const grid = rest.slice(0, 2);
  const list = rest.slice(2, 6);
  return (
    <section id={slug ? `section-${slug}` : undefined} className="scroll-mt-24">
      <SectionHeader title={title} slug={slug} share />
      <div className="grid gap-6 lg:grid-cols-12">
        <NewsCard
          article={lead}
          showExcerpt
          className={cn(
            grid.length === 0 ? "lg:col-span-12 lg:max-w-3xl" : "lg:col-span-5",
            list.length === 0 && grid.length > 0 && "lg:col-span-6",
          )}
        />
        {grid.length > 0 && (
          <div
            className={cn(
              "grid gap-6 sm:grid-cols-2",
              list.length > 0 ? "lg:col-span-4 lg:grid-cols-1" : "lg:col-span-6",
            )}
          >
            {grid.map((a) => (
              <NewsCard key={a.id} article={a} variant="compact" />
            ))}
          </div>
        )}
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
