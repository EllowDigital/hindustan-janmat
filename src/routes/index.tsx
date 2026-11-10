import { createFileRoute } from "@tanstack/react-router";
import { BreakingTicker } from "@/components/news/BreakingTicker";
import { HeroNews } from "@/components/news/HeroNews";
import { NewsCard } from "@/components/news/NewsCard";
import { SectionHeader } from "@/components/news/SectionHeader";
import { CategorySection } from "@/components/news/CategorySection";
import { TrendingList } from "@/components/news/TrendingList";
import { PhotoGallery } from "@/components/news/PhotoGallery";
import { VideoCard } from "@/components/news/VideoCard";
import { getByCategory, getFeatured, getLatest, getTrending, getVideos } from "@/data/news";
import { useLang } from "@/lib/i18n";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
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
  const featured = getFeatured();
  const lead = featured[0]!;
  const restFeatured = featured.slice(1);
  const featuredRow = restFeatured.slice(0, 4);
  const featuredIds = new Set(featured.map((a) => a.id));
  const nonFeatured = getLatest(20).filter((a) => !featuredIds.has(a.id));
  const heroSide = nonFeatured.slice(0, 5);
  const latest = nonFeatured.slice(5, 13);

  return (
    <>
      <BreakingTicker />
      <div className="container-news space-y-14 py-8">
        <HeroNews lead={lead} side={heroSide} />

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
              <TrendingList articles={getTrending(6)} />
            </div>
          </div>
        </div>

        <CategorySection
          title={t("national")}
          slug="national"
          articles={getByCategory("national")}
        />
        <CategorySection
          title={t("uttarPradesh")}
          slug="uttar-pradesh"
          articles={getByCategory("uttar-pradesh")}
        />
        <CategorySection
          title={t("politics")}
          slug="politics"
          articles={getByCategory("politics")}
        />

        <div className="grid gap-10 lg:grid-cols-2">
          <MiniSection title={t("educationJobs")} slug="education" />
          <MiniSection title={t("businessTech")} slug="business" extra="technology" />
        </div>
        <div className="grid gap-10 lg:grid-cols-2">
          <MiniSection title={t("nav_sports")} slug="sports" />
          <MiniSection title={t("nav_entertainment")} slug="entertainment" />
        </div>

        <PhotoGallery />
      </div>

      <section className="bg-navy py-12">
        <div className="container-news">
          <h2 className="mb-6 flex items-center gap-2.5 border-t-[3px] border-primary pt-3 text-2xl font-bold text-navy-foreground">
            {t("videos")}
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {getVideos().map((v) => (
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
  const list = [...getByCategory(slug), ...(extra ? getByCategory(extra) : [])]
    .filter((a, i, arr) => arr.findIndex((x) => x.id === a.id) === i)
    .sort((x, y) => y.publishedAt.localeCompare(x.publishedAt));
  if (!list.length) return null;
  const first = list[0]!;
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
