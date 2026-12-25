import { Link } from "@tanstack/react-router";
import { Play } from "lucide-react";
import { getContent, type Article } from "@/data/news";
import { useLang } from "@/lib/use-lang";
import { articleSharePath } from "@/lib/share";
import { ShareButton } from "./ShareButton";

export function VideoCard({ article }: { article: Article }) {
  const { lang } = useLang();
  const c = getContent(article, lang);
  return (
    <article className="group">
      <Link
        to="/article/$slug"
        params={{ slug: article.slug }}
        search={{ lang: article.lang }}
        className="img-zoom relative block aspect-video bg-navy"
      >
        <img
          src={article.image}
          alt={article.imageAlt}
          loading="lazy"
          width={640}
          height={360}
          className="h-full w-full object-cover opacity-80"
        />
        <span className="absolute inset-0 flex items-center justify-center">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform group-hover:scale-110">
            <Play className="ml-1 h-6 w-6 fill-current" />
          </span>
        </span>
        <span className="absolute bottom-2 right-2 bg-navy/85 px-1.5 py-0.5 text-xs font-semibold text-navy-foreground">
          {article.videoDuration}
        </span>
      </Link>
      <h3 lang={c.lang} className="mt-3 text-base font-semibold leading-snug text-navy-foreground">
        <Link
          to="/article/$slug"
          params={{ slug: article.slug }}
          search={{ lang: article.lang }}
          className="headline-link"
        >
          {c.title}
        </Link>
      </h3>
      <ShareButton
        path={articleSharePath(article.id)}
        title={c.title}
        className="mt-2 text-navy-foreground hover:bg-primary hover:text-primary-foreground"
      />
    </article>
  );
}
