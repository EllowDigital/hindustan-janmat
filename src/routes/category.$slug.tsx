import { createFileRoute, notFound, useNavigate } from "@tanstack/react-router";
import { NewsCard } from "@/components/news/NewsCard";
import { SectionHeader } from "@/components/news/SectionHeader";
import { TrendingList } from "@/components/news/TrendingList";
import { getTrending } from "@/data/news";
import { useLang } from "@/lib/use-lang";
import { storedLang } from "@/lib/i18n-storage";
import { publicationOptions, usePublication, usePublishedList } from "@/data/publication";
import { LocationFilter } from "@/components/news/LocationFilter";

import { listPublished } from "@/data/search.functions";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { absoluteSiteUrl } from "@/lib/site-url";

export const Route = createFileRoute("/category/$slug")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { page?: number; state?: string | undefined; city?: string | undefined } => ({
    ...(typeof s["state"] === "string" && s["state"] ? { state: s["state"].slice(0, 80) } : {}),
    ...(typeof s["city"] === "string" && s["city"] ? { city: s["city"].slice(0, 80) } : {}),
    page: Number(s["page"]) || 1,
  }),
  loaderDeps: ({ search }) => ({ page: search.page ?? 1, state: search.state, city: search.city }),
  loader: async ({ params, context, deps }) => {
    const publication = await context.queryClient.ensureQueryData(publicationOptions(storedLang()));
    const category = publication.categories.find((c) => c.slug === params.slug);
    if (params.slug !== "latest" && !category) throw notFound();
    const result = await listPublished({
      data: {
        category: params.slug,
        page: Math.max(1, Math.floor(deps.page)),
        lang: storedLang(),
        ...(deps.state ? { state: deps.state } : {}),
        ...(deps.state && deps.city ? { city: deps.city } : {}),
      },
    });
    return { slug: params.slug, category, ...result };
  },
  head: ({ params, loaderData }) => {
    const label =
      params.slug === "latest"
        ? "ताज़ा ख़बरें | Latest"
        : loaderData?.category
          ? `${loaderData.category.name_hi} | ${loaderData.category.name_en}`
          : "Section";
    return {
      meta: [
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { title: `${label} — हिन्दुस्तान जनमत` },
        { name: "description", content: `${label} — Hindustan Janmat news section.` },
        { property: "og:title", content: `${label} — Hindustan Janmat` },
        { property: "og:description", content: `${label} news from Hindustan Janmat.` },
        {
          property: "og:url",
          content: absoluteSiteUrl(`/category/${encodeURIComponent(params.slug)}`),
        },
      ],
      links: [
        { rel: "canonical", href: absoluteSiteUrl(`/category/${encodeURIComponent(params.slug)}`) },
      ],
    };
  },
  component: CategoryPage,
});

function CategoryPage() {
  const { slug, category, ...initial } = Route.useLoaderData();
  const { page = 1, state = "", city = "" } = Route.useSearch();
  const {
    articles: list,
    total,
    pageSize,
  } = usePublishedList(
    {
      category: slug,
      page: Math.max(1, Math.floor(page)),
      ...(state ? { state } : {}),
      ...(state && city ? { city } : {}),
    },
    initial,
  );
  const navigate = useNavigate();
  const { t, lang } = useLang();
  const { articles } = usePublication();

  const title =
    slug === "latest"
      ? t("latest")
      : category
        ? lang === "hi"
          ? category.name_hi
          : category.name_en
        : slug;
  const [lead, ...rest] = list;

  return (
    <div className="container-news py-8">
      <SectionHeader title={title} slug={slug} share viewAll={false} />
      <p className="-mt-3 mb-6 text-sm text-muted-foreground">
        {total} {t("stories")}
      </p>
      <LocationFilter
        state={state}
        city={city}
        onChange={(next) =>
          navigate({
            to: "/category/$slug",
            params: { slug },
            search: {
              page: 1,
              ...(next.state ? { state: next.state } : {}),
              ...(next.city ? { city: next.city } : {}),
            },
          })
        }
      />
      {!lead ? (
        <p className="py-16 text-center text-muted-foreground">{t("categoryEmpty")}</p>
      ) : (
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-8">
            <NewsCard article={lead} showExcerpt />
            <div className="mt-10 grid gap-x-6 gap-y-8 sm:grid-cols-2">
              {rest.map((a) => (
                <NewsCard key={a.id} article={a} variant="compact" showExcerpt />
              ))}
            </div>
          </div>
          <div className="lg:col-span-4">
            <TrendingList articles={getTrending(6, articles)} />
          </div>
        </div>
      )}
      <nav aria-label="News pages" className="mt-8 flex items-center justify-between gap-4">
        <Button
          variant="outline"
          disabled={page <= 1}
          onClick={() =>
            navigate({
              to: "/category/$slug",
              params: { slug },
              search: {
                state: state || undefined,
                city: city || undefined,
                page: Math.max(1, Math.floor(page)) - 1,
              },
            })
          }
        >
          <ChevronLeft />
          {lang === "hi" ? "पिछला" : "Previous"}
        </Button>
        <span className="text-sm">
          {Math.max(1, Math.floor(page))} / {Math.max(1, Math.ceil(total / pageSize))}
        </span>
        <Button
          variant="outline"
          disabled={page * pageSize >= total}
          onClick={() =>
            navigate({
              to: "/category/$slug",
              params: { slug },
              search: {
                state: state || undefined,
                city: city || undefined,
                page: Math.max(1, Math.floor(page)) + 1,
              },
            })
          }
        >
          {lang === "hi" ? "अगला" : "Next"}
          <ChevronRight />
        </Button>
      </nav>
    </div>
  );
}
