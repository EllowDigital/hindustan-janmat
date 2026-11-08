import { Link } from "@tanstack/react-router";
import { categories, type CategorySlug } from "@/data/news";
import { useLang } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export function CategoryLabel({
  slug,
  variant = "text",
  className,
}: {
  slug: CategorySlug;
  variant?: "text" | "solid";
  className?: string;
}) {
  const { lang } = useLang();
  return (
    <Link
      to="/category/$slug"
      params={{ slug }}
      className={cn(
        variant === "solid"
          ? "inline-block bg-primary px-2 py-0.5 text-xs font-bold tracking-wide text-primary-foreground hover:bg-primary-deep"
          : "kicker hover:text-primary-deep",
        className,
      )}
    >
      {categories[slug].label[lang]}
    </Link>
  );
}

export function DemoBadge({ className }: { className?: string }) {
  const { t } = useLang();
  return (
    <span
      className={cn(
        "inline-block border border-border px-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground",
        className,
      )}
    >
      {t("demoBadge")}
    </span>
  );
}
