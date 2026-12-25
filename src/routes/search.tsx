import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate, redirect } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { NewsCard } from "@/components/news/NewsCard";
import { SectionHeader } from "@/components/news/SectionHeader";
import { listPublished } from "@/data/search.functions";
import { useServerFn } from "@tanstack/react-start";
import { recordSearch } from "@/lib/public-submissions.functions";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useLang } from "@/lib/use-lang";
import { storedLang } from "@/lib/i18n-storage";
import { publicationOptions, usePublishedList } from "@/data/publication";
import { LocationFilter } from "@/components/news/LocationFilter";
import { Button } from "@/components/ui/button";
import { absoluteSiteUrl } from "@/lib/site-url";

export const Route = createFileRoute("/search")({
  validateSearch: (
    s: Record<string, unknown>,
  ): { q?: string; page?: number; state?: string | undefined; city?: string | undefined } => ({
    ...(typeof s["state"] === "string" && s["state"] ? { state: s["state"].slice(0, 80) } : {}),
    ...(typeof s["city"] === "string" && s["city"] ? { city: s["city"].slice(0, 80) } : {}),
    q: typeof s["q"] === "string" ? s["q"] : "",
    page: Number(s["page"]) || 1,
  }),
  loaderDeps: ({ search }) => ({
    q: search.q ?? "",
    page: search.page ?? 1,
    state: search.state,
    city: search.city,
  }),
  loader: async ({ context, deps }) => {
    await context.queryClient.ensureQueryData(publicationOptions(storedLang()));
    return listPublished({
      data: {
        q: deps.q.slice(0, 120),
        page: Math.max(1, Math.floor(deps.page)),
        lang: storedLang(),
        ...(deps.state ? { state: deps.state } : {}),
        ...(deps.state && deps.city ? { city: deps.city } : {}),
      },
    });
  },
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "खोजें | Search — हिन्दुस्तान जनमत" },
      { name: "description", content: "Search Hindustan Janmat news stories." },
      { property: "og:title", content: "Search — Hindustan Janmat" },
      { property: "og:description", content: "Search Hindustan Janmat news stories." },
      { property: "og:url", content: absoluteSiteUrl("/search") },
    ],
    links: [{ rel: "canonical", href: absoluteSiteUrl("/search") }],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q = "", page = 1, state = "", city = "" } = Route.useSearch();
  const { t, lang } = useLang();
  const result = usePublishedList(
    {
      q: q.slice(0, 120),
      page: Math.max(1, Math.floor(page)),
      ...(state ? { state } : {}),
      ...(state && city ? { city } : {}),
    },
    Route.useLoaderData(),
  );
  const record = useServerFn(recordSearch);
  const navigate = useNavigate();
  const [value, setValue] = useState(q);
  useEffect(() => setValue(q), [q]);
  const results = result.articles;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (value.trim()) {
      void record().catch(() => {});
    }
    navigate({
      to: "/search",
      search: {
        q: value.trim().slice(0, 120),
        page: 1,
        state: state || undefined,
        city: city || undefined,
      },
    });
  };
  return (
    <div className="container-news py-8">
      <SectionHeader title={t("searchResultsFor")} />
      <form onSubmit={submit} className="mb-8 flex max-w-2xl border-2 border-rule">
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={t("searchPlaceholder")}
          aria-label={t("search")}
          className="min-w-0 flex-1 bg-transparent px-4 py-3 outline-none"
        />
        <Button type="submit" className="h-auto shrink-0 px-4">
          <Search className="h-4 w-4" />
          {t("search")}
        </Button>
      </form>
      <LocationFilter
        state={state}
        city={city}
        onChange={(next) =>
          navigate({
            to: "/search",
            search: { q, page: 1, state: next.state || undefined, city: next.city || undefined },
          })
        }
      />
      {(q || state) && results.length === 0 && (
        <p className="text-muted-foreground">{t("noResults")}</p>
      )}
      {(q || state) && (
        <p className="mb-5 text-sm text-muted-foreground">
          {result.total} {t("stories")}
        </p>
      )}
      <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {results.map((a) => (
          <NewsCard key={a.id} article={a} variant="compact" showExcerpt />
        ))}
      </div>
      <nav
        aria-label="Search result pages"
        className="mt-8 flex items-center justify-between gap-4"
      >
        <Button
          variant="outline"
          disabled={page <= 1}
          onClick={() =>
            navigate({
              to: "/search",
              search: {
                q,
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
          {Math.max(1, Math.floor(page))} / {Math.max(1, Math.ceil(result.total / result.pageSize))}
        </span>
        <Button
          variant="outline"
          disabled={page * result.pageSize >= result.total}
          onClick={() =>
            navigate({
              to: "/search",
              search: {
                q,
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
