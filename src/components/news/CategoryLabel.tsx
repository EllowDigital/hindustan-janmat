import { Link } from "@tanstack/react-router";
import { categories, isCategorySlug } from "@/data/news";
import { useLang } from "@/lib/i18n";
import { usePublication } from "@/data/publication";
import { cn } from "@/lib/utils";

export function CategoryLabel({
  slug,
  variant = "text",
  className,
}: {
  slug: string;
  variant?: "text" | "solid";
  className?: string;
}) {
  const { lang } = useLang();
  const category = usePublication().categories.find((c) => c.slug === slug);
  const label = category
    ? lang === "hi"
      ? category.name_hi
      : category.name_en
    : isCategorySlug(slug)
      ? categories[slug].label[lang]
      : slug;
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
      {label}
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
