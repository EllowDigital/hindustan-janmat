import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { NewsCard } from "@/components/news/NewsCard";
import { SectionHeader } from "@/components/news/SectionHeader";
import { searchArticles } from "@/data/news";
import { useLang } from "@/lib/i18n";
import { publicationOptions, usePublication } from "@/data/publication";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/search")({
  validateSearch: (s: Record<string, unknown>): { q?: string | undefined } => ({
    q: typeof s["q"] === "string" ? s["q"] : undefined,
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(publicationOptions),
  head: () => ({
    meta: [
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { title: "खोजें | Search — हिन्दुस्तान जनमत" },
      { name: "description", content: "Search Hindustan Janmat news stories." },
      { property: "og:title", content: "Search — Hindustan Janmat" },
      { property: "og:description", content: "Search Hindustan Janmat news stories." },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q = "" } = Route.useSearch();
  const { t } = useLang();
  const navigate = useNavigate();
  const [value, setValue] = useState(q);
  useEffect(() => setValue(q), [q]);
  const { articles } = usePublication();
  const results = searchArticles(q, articles);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    navigate({ to: "/search", search: { q: value.trim() || undefined } });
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
      {q && results.length === 0 && <p className="text-muted-foreground">{t("noResults")}</p>}
      <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-4">
        {results.map((a) => (
          <NewsCard key={a.id} article={a} variant="compact" showExcerpt />
        ))}
      </div>
    </div>
  );
}
