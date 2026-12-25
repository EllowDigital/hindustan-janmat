import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { PlayCircle } from "lucide-react";
import { CategoryLabel } from "@/components/news/CategoryLabel";
import { NewsCard } from "@/components/news/NewsCard";
import { SectionHeader } from "@/components/news/SectionHeader";
import { TrendingList } from "@/components/news/TrendingList";
import { formatDate, getBySlug, getByCategory, getContent, getTrending } from "@/data/news";
import { useLang } from "@/lib/use-lang";
import { storedLang } from "@/lib/i18n-storage";
import { publicationOptions, usePublication } from "@/data/publication";
import { getPublishedArticle } from "@/data/publication.functions";
import { ArticleBody } from "@/components/news/ArticleBody";
import { useEffect } from "react";
import { ShareButton } from "@/components/news/ShareButton";
import { articleSharePath } from "@/lib/share";
import { useServerFn } from "@tanstack/react-start";
import { recordArticleView } from "@/lib/public-submissions.functions";
import { absoluteSiteUrl } from "@/lib/site-url";

export const Route = createFileRoute("/article/$slug")({
  validateSearch: (search: Record<string, unknown>): { lang?: "hi" | "en" } =>
    search["lang"] === "hi" || search["lang"] === "en" ? { lang: search["lang"] } : {},
  loaderDeps: ({ search }) => search,
  loader: async ({ params, context, deps }) => {
    await context.queryClient.ensureQueryData(publicationOptions(storedLang()));
    const article = await getPublishedArticle({ data: { slug: params.slug, ...deps } });
    if (!article) throw notFound();
    return { slug: article.slug, article };
  },
  head: ({ loaderData }) => {
    const a = loaderData?.article;
    const title = a ? a.title : "Unavailable";
    return {
      meta: [
        { title: `${title} — हिन्दुस्तान जनमत` },
        { name: "description", content: a?.excerpt ?? "Hindustan Janmat" },
        { property: "og:title", content: title },
        { property: "og:description", content: a?.excerpt ?? "Hindustan Janmat" },
        { property: "og:type", content: "article" },
        ...(a
          ? [
              {
                property: "og:url",
                content: absoluteSiteUrl(`/article/${encodeURIComponent(a.slug)}`),
              },
            ]
          : []),
        { name: "twitter:card", content: "summary_large_image" },
        ...(a?.image.startsWith("https://")
          ? [
              { property: "og:image", content: a.image },
              { name: "twitter:image", content: a.image },
            ]
          : []),
        ...(a
          ? [{ property: "article:published_time", content: a.publishedAt }]
          : [{ name: "robots", content: "noindex" }]),
      ],
      ...(a
        ? {
            links: [
              { rel: "canonical", href: absoluteSiteUrl(`/article/${encodeURIComponent(a.slug)}`) },
            ],
          }
        : {}),
      ...(a
        ? {
            scripts: [
              {
                type: "application/ld+json",
                children: JSON.stringify({
                  "@context": "https://schema.org",
                  "@type": "NewsArticle",
                  headline: a.title,
                  description: a.excerpt,
                  inLanguage: a.lang,
                  datePublished: a.publishedAt,
                  ...(a.image.startsWith("https://") ? { image: [a.image] } : {}),
                  ...(a.author ? { author: [{ "@type": "Person", name: a.author }] } : {}),
                  publisher: {
                    "@type": "NewsMediaOrganization",
                    name: "Hindustan Janmat",
                    url: absoluteSiteUrl("/"),
                  },
                }).replace(/</g, "\\u003c"),
              },
            ],
          }
        : {}),
    };
  },
  component: ArticlePage,
});

function ArticlePage() {
  const { article: a } = Route.useLoaderData();
  const { t, lang } = useLang();
  const requestedLang = Route.useSearch().lang;
  const contentLang = requestedLang ?? lang;
  const { articles } = usePublication();
  const record = useServerFn(recordArticleView);
  useEffect(() => {
    const key = `hj-view-${a.id}-${new Date().toISOString().slice(0, 10)}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
      void record({ data: { id: a.id } }).catch(() => {});
    } catch {
      /* Storage may be disabled; do not count repeatedly. */
    }
  }, [a.id, record]);
  const navigate = useNavigate();
  const translatedSlug = a.lang !== contentLang ? a.translations?.[contentLang]?.slug : undefined;
  useEffect(() => {
    if (translatedSlug)
      void navigate({
        to: "/article/$slug",
        params: { slug: translatedSlug },
        search: { lang: contentLang },
        replace: true,
      });
  }, [translatedSlug, contentLang, navigate]);
  const c = getContent(a, a.lang);
  const related = getByCategory(a.category, 8, articles)
    .filter(
      (x) => x.id !== a.id && (!a.translationGroup || x.translationGroup !== a.translationGroup),
    )
    .slice(0, 3);

  if (a.lang !== contentLang)
    return (
      <div className="container-news py-16 text-center">
        <p className="text-lg">
          {translatedSlug
            ? lang === "hi"
              ? "हिन्दी संस्करण खुल रहा है…"
              : "Opening the English version…"
            : lang === "hi"
              ? "यह ख़बर अभी हिन्दी में उपलब्ध नहीं है।"
              : "This story is not available in English yet."}
        </p>
        {!translatedSlug && (
          <Link to="/" className="mt-4 inline-block font-semibold text-primary underline">
            {t("nav_home")}
          </Link>
        )}
      </div>
    );
  return (
    <div className="container-news py-8">
      <div className="grid gap-10 lg:grid-cols-12">
        <article className="lg:col-span-8">
          <div className="flex items-center gap-3">
            <CategoryLabel slug={a.category} variant="solid" />
          </div>
          <h1
            lang={c.lang}
            className="mt-4 font-display text-3xl font-bold leading-tight md:text-5xl md:leading-[1.15]"
          >
            {c.title}
          </h1>
          <p lang={c.lang} className="mt-4 font-serif text-xl text-muted-foreground">
            {c.excerpt}
          </p>
          <p className="mt-4 border-y border-border py-3 text-sm text-muted-foreground">
            {[a.author, a.location].filter(Boolean).map((part) => (
              <span key={part}>
                <span className="font-semibold text-foreground">{part}</span> ·{" "}
              </span>
            ))}
            {formatDate(a.publishedAt, lang)} · {a.readMins} {t("minRead")}
          </p>
          <ShareButton
            variant="bar"
            path={articleSharePath(a.id)}
            title={c.title}
            className="mt-4"
          />
          {a.image && (
            <figure className="mt-6">
              <div className="relative">
                <img
                  src={a.image}
                  alt={a.imageAlt}
                  width={1200}
                  height={800}
                  className="aspect-[16/9] w-full object-cover"
                />
                {a.isVideo && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-navy/60 p-4 text-center text-navy-foreground">
                    <PlayCircle className="h-14 w-14" />
                    <p className="text-sm">{t("videoUnavailable")}</p>
                  </div>
                )}
              </div>
              <figcaption className="mt-2 text-xs text-muted-foreground">
                {a.imageCaption || a.imageAlt}
                {a.imageCredit ? ` · ${a.imageCredit}` : ""}
              </figcaption>
            </figure>
          )}
          <div lang={c.lang} className="mt-6 space-y-5 font-serif text-lg leading-relaxed">
            {c.structuredBody ? (
              <ArticleBody blocks={c.structuredBody} />
            ) : (
              c.body.map((p, i) => <p key={i}>{p}</p>)
            )}
          </div>

          <ShareButton
            variant="bar"
            path={articleSharePath(a.id)}
            title={c.title}
            className="mt-8 border-t border-border pt-5"
          />
          <Link
            to="/"
            className="mt-6 inline-block font-semibold text-primary hover:text-primary-deep"
          >
            ← {t("backHome")}
          </Link>
          {related.length > 0 && (
            <section className="mt-12">
              <SectionHeader title={t("related")} slug={a.category} />
              <div className="grid gap-6 sm:grid-cols-3">
                {related.map((r) => (
                  <NewsCard key={r.id} article={r} variant="compact" />
                ))}
              </div>
            </section>
          )}
        </article>
        <div className="lg:col-span-4">
          <div className="lg:sticky lg:top-16">
            <TrendingList articles={getTrending(6, articles)} />
          </div>
        </div>
      </div>
    </div>
  );
}
