import { Link } from "@tanstack/react-router";
import { formatDate, getContent, type Article } from "@/data/news";
import { useLang } from "@/lib/use-lang";
import { articleSharePath } from "@/lib/share";
import { cn } from "@/lib/utils";
import { CategoryLabel } from "./CategoryLabel";
import { ShareButton } from "./ShareButton";

/** Lead story. `wide` lays the picture beside the text when the lead has the row to itself. */
export function HeroNews({
  lead,
  wide = false,
  className,
}: {
  lead: Article;
  wide?: boolean;
  className?: string;
}) {
  const { lang, t } = useLang();
  const c = getContent(lead, lang);
  const link = {
    to: "/article/$slug" as const,
    params: { slug: lead.slug },
    search: { lang: lead.lang },
  };
  const split = wide && Boolean(lead.image);
  return (
    <article className={cn(split && "grid gap-6 md:grid-cols-2 md:items-center", className)}>
      {lead.image && (
        <Link {...link} className="img-zoom block aspect-[16/9] bg-muted">
          <img
            src={lead.image}
            alt={lead.imageAlt}
            width={1600}
            height={900}
            fetchPriority="high"
            className="h-full w-full object-cover"
          />
        </Link>
      )}
      <div className={cn(lead.image && !split && "mt-4")}>
        <CategoryLabel slug={lead.category} variant="solid" />
        <h1
          lang={c.lang}
          className={cn(
            "mt-3 font-display font-bold leading-tight",
            lead.image ? "text-2xl sm:text-3xl lg:text-4xl" : "text-3xl sm:text-4xl lg:text-5xl",
          )}
        >
          <Link {...link} className="headline-link">
            {c.title}
          </Link>
        </h1>
        {c.excerpt && (
          <p lang={c.lang} className="mt-3 line-clamp-3 text-base text-muted-foreground sm:text-lg">
            {c.excerpt}
          </p>
        )}
        <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <p className="min-w-0 text-sm text-muted-foreground">
            {[lead.author, lead.location].filter(Boolean).map((part) => (
              <span key={part}>
                <span className="font-semibold text-foreground">{part}</span> ·{" "}
              </span>
            ))}
            <time dateTime={lead.publishedAt}>{formatDate(lead.publishedAt, lang)}</time> ·{" "}
            {lead.readMins} {t("minRead")}
          </p>
          <ShareButton path={articleSharePath(lead.id)} title={c.title} />
        </div>
      </div>
    </article>
  );
}
