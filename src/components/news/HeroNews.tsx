import { Link } from "@tanstack/react-router";
import { formatDate, getContent, type Article } from "@/data/news";
import { useLang } from "@/lib/i18n";
import { CategoryLabel } from "./CategoryLabel";
import { NewsCard } from "./NewsCard";

export function HeroNews({ lead, side }: { lead: Article; side: Article[] }) {
  const { lang, t } = useLang();
  const c = getContent(lead, lang);
  return (
    <section className="grid gap-8 lg:grid-cols-12">
      <article className="lg:col-span-8">
        <Link
          to="/article/$slug"
          params={{ slug: lead.slug }}
          search={{ lang: lead.lang }}
          className="img-zoom block aspect-[16/9] bg-muted"
        >
          <img
            src={lead.image}
            alt={lead.imageAlt}
            width={1600}
            height={912}
            className="h-full w-full object-cover"
          />
        </Link>
        <div className="mt-4">
          <CategoryLabel slug={lead.category} variant="solid" />
          <h1
            lang={c.lang}
            className="mt-3 font-display text-3xl font-bold leading-tight md:text-[2.6rem] md:leading-[1.2]"
          >
            <Link
              to="/article/$slug"
              params={{ slug: lead.slug }}
              search={{ lang: lead.lang }}
              className="headline-link"
            >
              {c.title}
            </Link>
          </h1>
          <p lang={c.lang} className="mt-3 max-w-3xl text-lg text-muted-foreground">
            {c.excerpt}
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            <span className="font-semibold text-foreground">{lead.author}</span> · {lead.location} ·{" "}
            {formatDate(lead.publishedAt, lang)} · {lead.readMins} {t("minRead")}
          </p>
        </div>
      </article>
      <aside className="grid gap-6 sm:grid-cols-2 lg:col-span-4 lg:flex lg:flex-col lg:gap-2 lg:border-l lg:border-border lg:pl-8">
        {side[0] && <NewsCard article={side[0]} variant="compact" className="lg:mb-2" />}
        <div>
          {side.slice(1).map((a) => (
            <NewsCard key={a.id} article={a} variant="list" />
          ))}
        </div>
      </aside>
    </section>
  );
}
