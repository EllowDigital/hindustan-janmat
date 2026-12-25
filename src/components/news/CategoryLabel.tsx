import { Link } from "@tanstack/react-router";
import { useLang } from "@/lib/use-lang";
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
  const label = category ? (lang === "hi" ? category.name_hi : category.name_en) : slug;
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
