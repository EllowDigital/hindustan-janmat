import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useLang } from "@/lib/use-lang";
import { sectionSharePath } from "@/lib/share";
import { ShareButton } from "./ShareButton";

export function SectionHeader({
  title,
  slug,
  share = false,
  viewAll = true,
}: {
  title: string;
  slug?: string | undefined;
  /** Adds a share button for this section's own page. */
  share?: boolean;
  viewAll?: boolean;
}) {
  const { t } = useLang();
  return (
    <div className="section-rule mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
      <h2 className="flex min-w-0 items-center gap-2.5 break-words text-2xl font-bold md:text-[1.7rem]">
        <span className="inline-block h-5 w-1.5 shrink-0 bg-primary" aria-hidden />
        {title}
      </h2>
      {slug && (
        <div className="flex shrink-0 items-center gap-1">
          {share && <ShareButton path={sectionSharePath(slug)} title={title} />}
          {viewAll && (
            <Link
              to="/category/$slug"
              params={{ slug }}
              className="inline-flex items-center text-sm font-semibold text-primary hover:text-primary-deep"
            >
              {t("viewAll")} <ChevronRight className="h-4 w-4" />
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
