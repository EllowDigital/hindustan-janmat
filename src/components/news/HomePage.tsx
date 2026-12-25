import { Link } from "@tanstack/react-router";
import { Newspaper } from "lucide-react";
import { formatDate, getByCategory, getContent, getVideos, type Article } from "@/data/news";
import { planHomepage } from "@/data/homepage";
import { getSectionLinks } from "@/data/navigation";
import { usePublication } from "@/data/publication";
import { useLang } from "@/lib/use-lang";
import { BreakingTicker } from "./BreakingTicker";
import { CategorySection } from "./CategorySection";
import { HeroNews } from "./HeroNews";
import { NewsCard } from "./NewsCard";
import { PhotoGallery } from "./PhotoGallery";
import { SectionHeader } from "./SectionHeader";
import { VideoCard } from "./VideoCard";

const leadSpan = { 12: "lg:col-span-12", 9: "lg:col-span-9", 6: "lg:col-span-6" } as const;

function UpdatesRail({ stories }: { stories: Article[] }) {
  const { lang, t } = useLang();
  return (
    <aside aria-labelledby="latest-updates" className="bg-paper p-4 sm:p-5">
      <h2
        id="latest-updates"
        className="flex items-center gap-2 border-b-2 border-rule pb-2 text-lg font-bold"
      >
        <span className="h-2 w-2 rounded-full bg-primary" aria-hidden /> {t("latestUpdates")}
      </h2>
      <ol className="mt-1">
        {stories.map((story) => {
          const c = getContent(story, lang);
          return (
            <li key={story.id} className="border-b border-border py-3 last:border-b-0 last:pb-0">
              <time dateTime={story.publishedAt} className="text-xs font-semibold text-primary">
                {formatDate(story.publishedAt, lang)}
              </time>
              <h3 lang={c.lang} className="mt-1 text-[15px] font-semibold leading-snug">
                <Link
                  to="/article/$slug"
                  params={{ slug: story.slug }}
                  search={{ lang: story.lang }}
                  className="headline-link"
                >
                  {c.title}
                </Link>
              </h3>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}

export function HomePage() {
  const { t, lang } = useLang();
  const { articles, categories } = usePublication();
  const { lead, secondary, updates, featuredRow, latest } = planHomepage(articles);
  const top = new Set([lead, ...secondary].map((story) => story?.id));
  const sections = getSectionLinks(categories, lang)
    .map((section) => ({
      ...section,
      stories: getByCategory(section.slug, 10, articles)
        .filter((story) => !top.has(story.id))
        .slice(0, 8),
    }))
    .filter((section) => section.stories.length > 0);
  const videos = getVideos(articles);
  const span = (12 - (secondary.length ? 3 : 0) - (updates.length ? 3 : 0)) as 12 | 9 | 6;

  return (
    <>
      <BreakingTicker />
      <div className="container-news space-y-10 py-5 sm:space-y-12 sm:py-6">
        <div className="space-y-5">
          {sections.length > 0 && (
            <nav
              aria-label={t("sections")}
              className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:px-0"
            >
              {sections.map((section) => (
                <a
                  key={section.slug}
                  href={`#section-${section.slug}`}
                  className="inline-flex min-h-9 shrink-0 items-center border border-border px-3 text-sm font-semibold transition-colors hover:border-primary hover:text-primary"
                >
                  {section.label}
                </a>
              ))}
            </nav>
          )}

          {lead ? (
            <section aria-label={t("topStories")} className="grid gap-8 lg:grid-cols-12">
              <HeroNews lead={lead} wide={span === 12} className={leadSpan[span]} />
              {secondary.length > 0 && (
                <div className="grid gap-6 sm:grid-cols-2 lg:col-span-3 lg:grid-cols-1 lg:content-start lg:border-l lg:border-border lg:pl-6">
                  {secondary.map((story) => (
                    <NewsCard key={story.id} article={story} variant="compact" />
                  ))}
                </div>
              )}
              {updates.length > 0 && (
                <div className="lg:col-span-3">
                  <UpdatesRail stories={updates} />
                </div>
              )}
            </section>
          ) : (
            <section className="border-y-[3px] border-rule px-4 py-14 text-center sm:py-20">
              <Newspaper className="mx-auto h-10 w-10 text-primary" aria-hidden />
              <h1 className="mt-4 font-display text-2xl font-bold sm:text-3xl">
                {t("noStoriesYet")}
              </h1>
              <p className="mx-auto mt-2 max-w-md text-muted-foreground">{t("noStoriesHint")}</p>
            </section>
          )}
        </div>

        {featuredRow.length > 0 && (
          <section>
            <SectionHeader title={t("featured")} />
            <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {featuredRow.map((story) => (
                <NewsCard key={story.id} article={story} variant="compact" />
              ))}
            </div>
          </section>
        )}

        {latest.length > 0 && (
          <section>
            <SectionHeader title={t("latest")} slug="latest" share />
            <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
              {latest.map((story) => (
                <NewsCard key={story.id} article={story} variant="compact" showExcerpt />
              ))}
            </div>
          </section>
        )}

        {sections.map((section) => (
          <CategorySection
            key={section.slug}
            title={section.label}
            slug={section.slug}
            articles={section.stories}
          />
        ))}

        <PhotoGallery />
      </div>

      {videos.length > 0 && (
        <section className="bg-navy py-12">
          <div className="container-news">
            <h2 className="mb-6 flex items-center gap-2.5 border-t-[3px] border-primary pt-3 text-2xl font-bold text-navy-foreground">
              {t("videos")}
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {videos.map((video) => (
                <VideoCard key={video.id} article={video} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
