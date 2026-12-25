import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { formatDate, getContent, type Article } from "@/data/news";
import { useLang } from "@/lib/use-lang";
import { cn } from "@/lib/utils";
import { articleSharePath } from "@/lib/share";
import { CategoryLabel } from "./CategoryLabel";
import { ShareButton } from "./ShareButton";

type Variant = "standard" | "compact" | "list" | "overlay";

export function NewsCard({
  article,
  variant = "standard",
  className,
  showExcerpt = false,
}: {
  article: Article;
  variant?: Variant;
  className?: string;
  showExcerpt?: boolean;
}) {
  const { lang } = useLang();
  const c = getContent(article, lang);
  const link = {
    to: "/article/$slug" as const,
    params: { slug: article.slug },
    search: { lang: article.lang },
  };

  if (variant === "list") {
    return (
      <article className={cn("flex gap-3 border-b border-border py-3 last:border-b-0", className)}>
        <div className="min-w-0 flex-1">
          <CategoryLabel slug={article.category} />
          <h3 lang={c.lang} className="mt-1 text-[15px] font-semibold leading-snug">
            <Link {...link} className="headline-link">
              {c.title}
            </Link>
          </h3>
        </div>
        {article.image && (
          <Link
            {...link}
            className="img-zoom block h-16 w-24 shrink-0 bg-muted"
            tabIndex={-1}
            aria-hidden
          >
            <img
              src={article.image}
              alt=""
              loading="lazy"
              width={96}
              height={64}
              className="h-full w-full object-cover"
            />
          </Link>
        )}
      </article>
    );
  }

  if (variant === "overlay") {
    return (
      <article className={cn("group relative overflow-hidden bg-navy", className)}>
        <Link {...link} className="img-zoom block aspect-[4/3]">
          {article.image && (
            <img
              src={article.image}
              alt={article.imageAlt}
              loading="lazy"
              width={800}
              height={600}
              className="h-full w-full object-cover opacity-85"
            />
          )}
        </Link>
        <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-navy via-navy/70 to-transparent p-4 pt-16">
          <span className="pointer-events-auto">
            <CategoryLabel slug={article.category} variant="solid" />
          </span>
          <h3
            lang={c.lang}
            className="mt-2 text-lg font-semibold leading-snug text-navy-foreground"
          >
            <Link {...link} className="headline-link pointer-events-auto">
              {c.title}
            </Link>
          </h3>
        </div>
      </article>
    );
  }

  const compact = variant === "compact";
  return (
    <article className={cn("group flex flex-col", className)}>
      {article.image && (
        <Link {...link} className="img-zoom relative block aspect-[16/10] bg-muted">
          <img
            src={article.image}
            alt={article.imageAlt}
            loading="lazy"
            width={640}
            height={400}
            className="h-full w-full object-cover"
          />
          {article.isVideo && (
            <span className="absolute bottom-2 left-2 inline-flex items-center gap-1 bg-primary px-2 py-1 text-xs font-semibold text-primary-foreground">
              <Play className="h-3 w-3 fill-current" /> {article.videoDuration}
            </span>
          )}
        </Link>
      )}
      <div
        className={cn(
          "flex flex-col gap-1.5",
          article.image ? "mt-3" : "border-t-2 border-rule pt-3",
        )}
      >
        <CategoryLabel slug={article.category} />
        <h3
          lang={c.lang}
          className={cn("font-semibold leading-snug", compact ? "text-base" : "text-lg md:text-xl")}
        >
          <Link {...link} className="headline-link">
            {c.title}
          </Link>
        </h3>
        {(showExcerpt || !article.image) && c.excerpt && (
          <p lang={c.lang} className="line-clamp-2 text-sm text-muted-foreground">
            {c.excerpt}
          </p>
        )}
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
          <p className="min-w-0 text-xs text-muted-foreground">
            {article.location && <>{article.location} · </>}
            <time dateTime={article.publishedAt}>{formatDate(article.publishedAt, lang)}</time>
          </p>
          <ShareButton path={articleSharePath(article.id)} title={c.title} className="-my-1.5" />
        </div>
      </div>
    </article>
  );
}
