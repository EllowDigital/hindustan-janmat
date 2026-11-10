import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import type { CategorySlug } from "@/data/news";
import { useLang } from "@/lib/i18n";

export function SectionHeader({
  title,
  slug,
}: {
  title: string;
  slug?: CategorySlug | "latest" | undefined;
}) {
  const { t } = useLang();
  return (
    <div className="section-rule mb-5 flex items-baseline justify-between gap-4">
      <h2 className="flex items-center gap-2.5 text-2xl font-bold md:text-[1.7rem]">
        <span className="inline-block h-5 w-1.5 bg-primary" aria-hidden />
        {title}
      </h2>
      {slug && (
        <Link
          to="/category/$slug"
          params={{ slug }}
          className="inline-flex shrink-0 items-center text-sm font-semibold text-primary hover:text-primary-deep"
        >
          {t("viewAll")} <ChevronRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}
