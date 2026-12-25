import { Link } from "@tanstack/react-router";
import { TrendingUp } from "lucide-react";
import { getContent, type Article } from "@/data/news";
import { useLang } from "@/lib/use-lang";

export function TrendingList({ articles }: { articles: Article[] }) {
  const { t, lang } = useLang();
  return (
    <section className="bg-paper p-5">
      <h2 className="mb-2 flex items-center gap-2 border-b-2 border-rule pb-2 text-xl font-bold">
        <TrendingUp className="h-5 w-5 text-primary" /> {t("trending")}
      </h2>
      <ol>
        {articles.map((a, i) => {
          const c = getContent(a, lang);
          return (
            <li key={a.id} className="flex gap-4 border-b border-border py-3 last:border-b-0">
              <span className="font-serif text-3xl font-bold leading-none text-primary/80">
                {String(i + 1).padStart(2, "0")}
              </span>
              <Link
                to="/article/$slug"
                params={{ slug: a.slug }}
                search={{ lang: a.lang }}
                lang={c.lang}
                className="headline-link text-[15px] font-semibold leading-snug"
              >
                {c.title}
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
