import { createFileRoute, notFound } from "@tanstack/react-router";
import { NewsCard } from "@/components/news/NewsCard";
import { SectionHeader } from "@/components/news/SectionHeader";
import { TrendingList } from "@/components/news/TrendingList";
import { categories, getByCategory, getLatest, getTrending, isCategorySlug } from "@/data/news";
import { useLang } from "@/lib/i18n";
import { publicationOptions, usePublication } from "@/data/publication";

export const Route = createFileRoute("/category/$slug")({
  loader: async ({ params, context }) => {
    const publication = await context.queryClient.ensureQueryData(publicationOptions);
    const category = publication.categories.find((c) => c.slug === params.slug);
    if (params.slug !== "latest" && !isCategorySlug(params.slug) && !category) throw notFound();
    return { slug: params.slug, category };
  },
  head: ({ params, loaderData }) => {
    const label =
      params.slug === "latest"
        ? "ताज़ा ख़बरें | Latest"
        : loaderData?.category
          ? `${loaderData.category.name_hi} | ${loaderData.category.name_en}`
          : isCategorySlug(params.slug)
            ? `${categories[params.slug].label.hi} | ${categories[params.slug].label.en}`
            : "Section";
    return {
      meta: [
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
        { title: `${label} — हिन्दुस्तान जनमत` },
        { name: "description", content: `${label} — Hindustan Janmat news section.` },
        { property: "og:title", content: `${label} — Hindustan Janmat` },
        { property: "og:description", content: `${label} news from Hindustan Janmat.` },
      ],
    };
  },
  component: CategoryPage,
});

function CategoryPage() {
  const { slug, category } = Route.useLoaderData();
  const { t, lang } = useLang();
  const { articles } = usePublication();
  const list = slug === "latest" ? getLatest(50, articles) : getByCategory(slug, 50, articles);
  const title =
    slug === "latest"
      ? t("latest")
      : category
        ? lang === "hi"
          ? category.name_hi
          : category.name_en
        : isCategorySlug(slug)
          ? categories[slug].label[lang]
          : slug;
  const [lead, ...rest] = list;

  return (
    <div className="container-news py-8">
      <SectionHeader title={title} />
      <p className="-mt-3 mb-6 text-sm text-muted-foreground">
        {list.length} {t("stories")}
      </p>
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
    </div>
  );
}
