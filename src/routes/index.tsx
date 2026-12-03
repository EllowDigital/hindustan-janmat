import { createFileRoute } from "@tanstack/react-router";
import { BreakingTicker } from "@/components/news/BreakingTicker";
import { HeroNews } from "@/components/news/HeroNews";
import { NewsCard } from "@/components/news/NewsCard";
import { SectionHeader } from "@/components/news/SectionHeader";
import { CategorySection } from "@/components/news/CategorySection";
import { TrendingList } from "@/components/news/TrendingList";

import { VideoCard } from "@/components/news/VideoCard";
import { getByCategory, getFeatured, getLatest, getTrending, getVideos } from "@/data/news";
import { storedLang, useLang } from "@/lib/i18n";
import { publicationOptions, usePublication } from "@/data/publication";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(publicationOptions(storedLang())),
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "हिन्दुस्तान जनमत | Hindustan Janmat — Your News. Your Voice. Your Nation." },
      {
        name: "description",
        content:
          "देश, उत्तर प्रदेश, लखनऊ, कानपुर, राजनीति, व्यापार, शिक्षा, खेल और मनोरंजन की ख़बरें — हिन्दी और English में।",
      },
      { property: "og:title", content: "हिन्दुस्तान जनमत | Hindustan Janmat" },
      { property: "og:description", content: "Your News. Your Voice. Your Nation." },
    ],
  }),
  component: Index,
});

function Index() {
  const { t } = useLang();
  const { articles } = usePublication();
  const featured = getFeatured(articles);
  const lead = featured[0] ?? getLatest(1, articles)[0];
  const restFeatured = featured.slice(1);
  const featuredRow = restFeatured.slice(0, 4);
  const featuredIds = new Set(featured.map((a) => a.id));
  const nonFeatured = getLatest(20, articles).filter((a) => !featuredIds.has(a.id));
  const heroSide = nonFeatured.slice(0, 5);
  const latest = nonFeatured.slice(5, 13);

  return (
    <>
      <BreakingTicker />
      <div className="container-news space-y-14 py-8">
        {lead ? (
          <HeroNews lead={lead} side={heroSide} />
        ) : (
          <section className="border-y border-border py-20">
            <h1 className="text-3xl">हिन्दुस्तान जनमत</h1>
            <p className="mt-4 text-muted-foreground">{t("categoryEmpty")}</p>
          </section>
        )}

        {featuredRow.length > 0 && (
          <section>
            <SectionHeader title={t("featured")} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featuredRow.map((a) => (
                <NewsCard key={a.id} article={a} variant="overlay" />
              ))}
            </div>
          </section>
        )}

        <div className="grid gap-10 lg:grid-cols-12">
          <section className="lg:col-span-8">
            <SectionHeader title={t("latest")} slug="latest" />
            <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2">
              {latest.map((a) => (
                <NewsCard key={a.id} article={a} variant="compact" />
              ))}
            </div>
          </section>
          <div className="lg:col-span-4">
            <div className="lg:sticky lg:top-16">
              <TrendingList articles={getTrending(6, articles)} />
            </div>
          </div>
        </div>

        <CategorySection
          title={t("national")}
          slug="national"
          articles={getByCategory("national", 8, articles)}
        />
        <CategorySection
          title={t("uttarPradesh")}
          slug="uttar-pradesh"
          articles={getByCategory("uttar-pradesh", 8, articles)}
        />
        <CategorySection
          title={t("politics")}
          slug="politics"
          articles={getByCategory("politics", 8, articles)}
        />

        <div className="grid gap-10 lg:grid-cols-2">
          <MiniSection title={t("educationJobs")} slug="education" />
          <MiniSection title={t("businessTech")} slug="business" extra="technology" />
        </div>
        <div className="grid gap-10 lg:grid-cols-2">
          <MiniSection title={t("nav_sports")} slug="sports" />
          <MiniSection title={t("nav_entertainment")} slug="entertainment" />
        </div>
      </div>

      <section className="bg-navy py-12">
        <div className="container-news">
          <h2 className="mb-6 flex items-center gap-2.5 border-t-[3px] border-primary pt-3 text-2xl font-bold text-navy-foreground">
            {t("videos")}
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {getVideos(articles).map((v) => (
              <VideoCard key={v.id} article={v} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function MiniSection({
  title,
  slug,
  extra,
}: {
  title: string;
  slug: "education" | "business" | "sports" | "entertainment";
  extra?: "technology";
}) {
  const { articles } = usePublication();
  const list = [
    ...getByCategory(slug, 8, articles),
    ...(extra ? getByCategory(extra, 8, articles) : []),
  ]
    .filter((a, i, arr) => arr.findIndex((x) => x.id === a.id) === i)
    .sort((x, y) => y.publishedAt.localeCompare(x.publishedAt));
  if (!list.length) return null;
  const first = list[0];
  if (!first) return null;
  const rest = list.slice(1);
  return (
    <section>
      <SectionHeader title={title} slug={slug} />
      <div className="grid gap-6 sm:grid-cols-2">
        <NewsCard article={first} showExcerpt />
        <div>
          {rest.slice(0, 4).map((a) => (
            <NewsCard key={a.id} article={a} variant="list" />
          ))}
        </div>
      </div>
    </section>
  );
}
