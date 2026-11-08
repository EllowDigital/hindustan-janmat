import { useState, type FormEvent } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { getContent, searchArticles } from "@/data/news";
import { useLang } from "@/lib/i18n";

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
  const results = searchArticles(q).slice(0, 5);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!q.trim()) return;
    onOpenChange(false);
    navigate({ to: "/search", search: { q: q.trim() } });
  };

  const go = (slug: string) => {
    onOpenChange(false);
    navigate({ to: "/article/$slug", params: { slug } });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="top-[15%] max-w-2xl translate-y-0 gap-0 p-0">
        <DialogTitle className="sr-only">{t("search")}</DialogTitle>
        <form
          onSubmit={submit}
          className="flex items-center gap-3 border-b-2 border-rule px-4 py-3"
        >
          <Search className="h-5 w-5 text-primary" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("searchPlaceholder")}
            aria-label={t("search")}
            className="flex-1 bg-transparent py-1 text-lg outline-none placeholder:text-muted-foreground"
          />
          <button
            type="submit"
            className="bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground hover:bg-primary-deep"
          >
            {t("search")}
          </button>
        </form>
        {q.trim() && (
          <ul className="max-h-80 overflow-y-auto p-2">
            {results.length === 0 && (
              <li className="p-3 text-sm text-muted-foreground">{t("noResults")}</li>
            )}
            {results.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  onClick={() => go(a.slug)}
                  className="flex w-full items-center gap-3 p-2 text-left hover:bg-accent"
                >
                  <img src={a.image} alt="" className="h-12 w-16 shrink-0 object-cover" />
                  <span className="text-sm font-semibold leading-snug">
                    {getContent(a, lang).title}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
