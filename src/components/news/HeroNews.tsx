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
            <Link to="/article/$slug" params={{ slug: lead.slug }} className="headline-link">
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
      <aside className="flex flex-col gap-6 lg:col-span-4 lg:border-l lg:border-border lg:pl-8">
        {side.map((a, i) => (
          <div key={a.id} className={i > 0 ? "border-t border-border pt-6" : ""}>
            <NewsCard article={a} variant="compact" />
          </div>
        ))}
      </aside>
    </section>
  );
}
