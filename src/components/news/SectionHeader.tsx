import { Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { useLang } from "@/lib/i18n";

export function SectionHeader({ title, slug }: { title: string; slug?: string | undefined }) {
  const { t } = useLang();
  return (
    <div className="section-rule mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
      <h2 className="flex min-w-0 items-center gap-2.5 break-words text-2xl font-bold md:text-[1.7rem]">
        <span className="inline-block h-5 w-1.5 shrink-0 bg-primary" aria-hidden />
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
