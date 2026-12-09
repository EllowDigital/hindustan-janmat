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
        content: "हिन्दुस्तान जनमत की प्रकाशित ख़बरें और समाचार खंड — हिन्दी और English में।",
      },
      { property: "og:title", content: "हिन्दुस्तान जनमत | Hindustan Janmat" },
      { property: "og:description", content: "Your News. Your Voice. Your Nation." },
    ],
  }),
  component: Index,
});

function Index() {
  const { t, lang } = useLang();
  const { articles, categories } = usePublication();
  const featured = getFeatured(articles);
  const lead = featured[0] ?? getLatest(1, articles)[0];
  const restFeatured = featured.slice(1);
  const featuredRow = restFeatured.slice(0, 4);
  const featuredIds = new Set(featured.map((a) => a.id));
  const nonFeatured = getLatest(20, articles).filter(
    (a) => !featuredIds.has(a.id) && a.id !== lead?.id,
  );
  const heroSide = nonFeatured.slice(0, 5);
  const topIds = new Set([lead?.id, ...heroSide.map((a) => a.id), ...featuredRow.map((a) => a.id)]);
  const latest = getLatest(
    8,
    articles.filter((a) => !topIds.has(a.id)),
  );
  const videos = getVideos(articles);

  return (
    <>
      <BreakingTicker />
      <div className="container-news space-y-10 py-6 sm:space-y-12 sm:py-8">
        {lead ? (
          <HeroNews lead={lead} side={heroSide} />
        ) : (
          <section className="border-b border-border pb-10 pt-2 sm:pb-14">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-4 border-b-2 border-rule pb-4">
              <h1 className="min-w-0 text-2xl font-bold sm:text-3xl">{t("latest")}</h1>
              <span className="text-xs text-muted-foreground">0 {t("stories")}</span>
            </div>
            <p className="py-10 text-base text-muted-foreground">
              {lang === "hi"
                ? "अभी कोई ख़बर प्रकाशित नहीं हुई है।"
                : "No stories have been published yet."}
            </p>
          </section>
        )}

        {featuredRow.length > 0 && (
          <section>
            <SectionHeader title={t("featured")} />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featuredRow.map((a) => (
                <NewsCard key={a.id} article={a} variant="compact" />
              ))}
            </div>
          </section>
        )}

        {latest.length > 0 && (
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
        )}

        {categories.map((category) => (
          <CategorySection
            key={category.slug}
            title={lang === "hi" ? category.name_hi : category.name_en}
            slug={category.slug}
            articles={getByCategory(category.slug, 8, articles)}
          />
        ))}
      </div>

      {videos.length > 0 && (
        <section className="bg-navy py-12">
          <div className="container-news">
            <h2 className="mb-6 flex items-center gap-2.5 border-t-[3px] border-primary pt-3 text-2xl font-bold text-navy-foreground">
              {t("videos")}
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {videos.map((v) => (
                <VideoCard key={v.id} article={v} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
