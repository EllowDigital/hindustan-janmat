import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { getContent } from "@/data/news";
import { useLang } from "@/lib/use-lang";
import { useQuery } from "@tanstack/react-query";
import { listPublished } from "@/data/search.functions";
import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { recordSearch } from "@/lib/public-submissions.functions";
import { Button } from "@/components/ui/button";

export function SearchDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const { t, lang } = useLang();
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const record = useServerFn(recordSearch);
  useEffect(() => {
    const timer = setTimeout(() => setQuery(q.trim().slice(0, 120)), 300);
    return () => clearTimeout(timer);
  }, [q]);
  const publication = useQuery({
    queryKey: ["search-suggestions", lang, query],
    queryFn: () => listPublished({ data: { q: query, page: 1, lang } }),
    enabled: open && Boolean(query),
  });
  const results = (publication.data?.articles ?? []).slice(0, 5);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    void record().catch(() => {});

    onOpenChange(false);
    navigate({ to: "/search", search: { q: q.trim() } });
  };

  const go = (slug: string) => {
    onOpenChange(false);
    navigate({ to: "/article/$slug", params: { slug } });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[15%] w-[calc(100%-2rem)] max-w-2xl translate-y-0 gap-0 p-0">
        <DialogTitle className="sr-only">{t("search")}</DialogTitle>
        <form
          onSubmit={submit}
          className="flex min-w-0 w-full items-center gap-3 border-b-2 border-rule pl-4 pr-12 py-3"
        >
          <Search className="h-5 w-5 text-primary" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("search")}
            className="min-w-0 flex-1 bg-transparent py-1 text-lg outline-none placeholder:text-muted-foreground"
          />
          <Button type="submit" className="shrink-0 px-3">
            {t("search")}
          </Button>
        </form>
        {q.trim() && (
          <ul className="max-h-80 overflow-y-auto p-2">
            {publication.error && (
              <li role="alert" className="p-3 text-sm text-destructive">
                {lang === "hi" ? "ख़बरें लोड नहीं हो सकीं।" : "News could not be loaded."}
              </li>
            )}
            {!publication.isPending && !publication.error && results.length === 0 && (
              <li className="p-3 text-sm text-muted-foreground">{t("noResults")}</li>
            )}
            {results.map((a) => (
              <li key={a.id}>
                <Button
                  variant="ghost"
                  type="button"
                  onClick={() => go(a.slug)}
                  className="flex h-auto w-full items-center justify-start gap-3 p-2 text-left whitespace-normal"
                >
                  <img src={a.image} alt="" className="h-12 w-16 shrink-0 object-cover" />
                  <span className="text-sm font-semibold leading-snug">
                    {getContent(a, lang).title}
                  </span>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
