import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, Search } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { navItems } from "@/data/news";
import { useLang } from "@/lib/i18n";
import type { Lang } from "@/lib/translations";
import { cn } from "@/lib/utils";
import { SearchDialog } from "./SearchDialog";
import { useQuery } from "@tanstack/react-query";
import { publicationOptions } from "@/data/publication";

function LanguageSwitcher({ className }: { className?: string }) {
  const { lang, setLang, t } = useLang();
  const opts: { v: Lang; label: string }[] = [
    { v: "hi", label: "हिन्दी" },
    { v: "en", label: "English" },
  ];
  return (
    <div
      role="group"
      aria-label={t("language")}
      className={cn("inline-flex border border-current/30 text-xs font-semibold", className)}
    >
      {opts.map((o) => (
        <button
          key={o.v}
          type="button"
          aria-pressed={lang === o.v}
          onClick={() => setLang(o.v)}
          className={cn(
            "px-2.5 py-1 transition-colors",
            lang === o.v ? "bg-primary text-primary-foreground" : "hover:bg-primary/15",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function TodayDate() {
  const { lang } = useLang();
  const [text, setText] = useState("");
  useEffect(() => {
    setText(
      new Intl.DateTimeFormat(lang === "hi" ? "hi-IN" : "en-IN", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Asia/Kolkata",
      }).format(new Date()),
    );
  }, [lang]);
  return <span suppressHydrationWarning>{text || "\u00a0"}</span>;
}

export function NavLinks({
  onNavigate,
  className,
  itemClassName,
}: {
  onNavigate?: () => void;
  className?: string;
  itemClassName?: string;
}) {
  const { t, lang } = useLang();
  const publication = useQuery(publicationOptions(lang)).data;
  return (
    <ul className={className}>
      {navItems.map((item) => (
        <li key={item.key}>
          {item.slug === null ? (
            <Link
              to="/"
              onClick={onNavigate}
              activeOptions={{ exact: true }}
              className={itemClassName}
              activeProps={{ "data-active": "true" }}
            >
              {t(item.key)}
            </Link>
          ) : (
            <Link
              to="/category/$slug"
              params={{ slug: item.slug }}
              onClick={onNavigate}
              className={itemClassName}
              activeProps={{ "data-active": "true" }}
            >
              {t(item.key)}
            </Link>
          )}
        </li>
      ))}
      {publication?.categories
        .filter((c) => !navItems.some((item) => item.slug === c.slug))
        .map((c) => (
          <li key={c.id}>
            <Link
              to="/category/$slug"
              params={{ slug: c.slug }}
              onClick={onNavigate}
              className={itemClassName}
              activeProps={{ "data-active": "true" }}
            >
              {lang === "hi" ? c.name_hi : c.name_en}
            </Link>
          </li>
        ))}
    </ul>
  );
}

export function Header() {
  const { t, lang, setLang } = useLang();
  const settings = useQuery(publicationOptions(lang)).data?.settings;
  useEffect(() => {
    if (settings?.default_language && !localStorage.getItem("hj-ui-lang"))
      setLang(settings.default_language);
  }, [settings?.default_language, setLang]);
  useEffect(() => {
    if (!settings?.favicon_url) return;
    const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!icon) return;
    const previous = icon.href;
    icon.href = settings.favicon_url;
    return () => {
      icon.href = previous;
    };
  }, [settings?.favicon_url]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="bg-background">
      <div className="bg-navy text-navy-foreground">
        <div className="container-news flex h-9 items-center justify-between gap-4 text-xs">
          <TodayDate />
          <div className="flex items-center gap-4">
            <LanguageSwitcher />
          </div>
        </div>
      </div>

      <div className="container-news flex items-center justify-between gap-4 py-4 md:py-6">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <button type="button" aria-label={t("menu")} className="p-2 lg:hidden">
              <Menu className="h-6 w-6" />
            </button>
          </SheetTrigger>
          <SheetContent side="left" className="w-72 p-0">
            <SheetTitle className="border-b-2 border-rule p-5 font-display text-2xl text-primary">
              {t("brandHi")}
            </SheetTitle>
            <NavLinks
              onNavigate={() => setMenuOpen(false)}
              className="flex flex-col p-2"
              itemClassName="block border-b border-border px-3 py-3 font-semibold hover:text-primary data-[active=true]:text-primary"
            />
            <div className="p-5">
              <LanguageSwitcher />
            </div>
          </SheetContent>
        </Sheet>

        <Link
          to="/"
          className="flex flex-1 flex-col items-center text-center lg:items-start lg:text-left"
        >
          {settings?.logo_url && (
            <img
              src={settings.logo_url}
              alt={settings.name_en}
              className="mb-2 h-12 w-auto max-w-40 object-contain"
            />
          )}
          <span className="font-display text-3xl font-bold leading-none text-primary sm:text-4xl md:text-5xl">
            {settings?.name_hi ?? t("brandHi")}
          </span>
          <span className="mt-1.5 font-serif text-xs font-bold tracking-[0.35em] text-navy sm:text-sm">
            {settings?.name_en ?? t("brandEn")}
          </span>
        </Link>

        <p className="hidden max-w-xs border-l-2 border-primary pl-4 font-serif text-base italic text-muted-foreground lg:block">
          {settings?.tagline ?? t("tagline")}
        </p>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label={t("search")}
          className="flex items-center gap-2 p-2 hover:text-primary"
        >
          <Search className="h-5 w-5" />
          <span className="hidden text-sm font-semibold md:inline">{t("search")}</span>
        </button>
      </div>

      <nav
        aria-label="Main"
        className="sticky top-0 z-40 hidden border-y-2 border-rule bg-background lg:block"
      >
        <NavLinks
          className="container-news flex items-center justify-between"
          itemClassName="relative block px-1 py-3 text-[15px] font-semibold text-foreground transition-colors hover:text-primary data-[active=true]:text-primary data-[active=true]:after:absolute data-[active=true]:after:inset-x-0 data-[active=true]:after:bottom-0 data-[active=true]:after:h-[3px] data-[active=true]:after:bg-primary"
        />
      </nav>
      <nav aria-label="Sections" className="border-y-2 border-rule lg:hidden">
        <NavLinks
          className="container-news flex gap-5 overflow-x-auto whitespace-nowrap py-2.5 [scrollbar-width:none]"
          itemClassName="text-sm font-semibold hover:text-primary data-[active=true]:text-primary"
        />
      </nav>

      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  );
}
