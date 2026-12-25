import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Menu, Search } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { getSectionLinks } from "@/data/navigation";
import { useLang } from "@/lib/use-lang";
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
      className={cn("inline-flex shrink-0 border border-border", className)}
    >
      {opts.map((o) => (
        <Button
          key={o.v}
          type="button"
          variant="ghost"
          size="sm"
          aria-pressed={lang === o.v}
          onClick={() => setLang(o.v)}
          className={cn(
            "h-8 rounded-none px-3 text-xs",
            lang === o.v
              ? "bg-primary text-primary-foreground hover:bg-primary-deep hover:text-primary-foreground"
              : "text-muted-foreground",
          )}
        >
          {o.label}
        </Button>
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
  return <span className="min-w-0 truncate text-xs text-muted-foreground">{text || "\u00a0"}</span>;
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
  const sections = getSectionLinks(publication?.categories ?? [], lang);
  return (
    <ul className={className}>
      <li className="shrink-0">
        <Link
          to="/"
          onClick={onNavigate}
          activeOptions={{ exact: true }}
          className={itemClassName}
          activeProps={{ "data-active": "true" }}
        >
          {t("nav_home")}
        </Link>
      </li>
      <li className="shrink-0">
        <Link
          to="/category/$slug"
          params={{ slug: "latest" }}
          onClick={onNavigate}
          className={itemClassName}
          activeProps={{ "data-active": "true" }}
        >
          {t("nav_latest")}
        </Link>
      </li>
      {sections.map((section) => (
        <li key={section.slug} className="shrink-0">
          <Link
            to="/category/$slug"
            params={{ slug: section.slug }}
            onClick={onNavigate}
            className={itemClassName}
            activeProps={{ "data-active": "true" }}
          >
            {section.label}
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
    const icons = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel="icon"]'));
    const previous = icons.map((icon) => ({
      icon,
      href: icon.getAttribute("href"),
      type: icon.getAttribute("type"),
      sizes: icon.getAttribute("sizes"),
    }));
    for (const { icon } of previous) {
      icon.setAttribute("href", settings.favicon_url);
      icon.removeAttribute("type");
      icon.removeAttribute("sizes");
    }
    return () => {
      for (const { icon, href, type, sizes } of previous) {
        if (href === null) icon.removeAttribute("href");
        else icon.setAttribute("href", href);
        if (type === null) icon.removeAttribute("type");
        else icon.setAttribute("type", type);
        if (sizes === null) icon.removeAttribute("sizes");
        else icon.setAttribute("sizes", sizes);
      }
    };
  }, [settings?.favicon_url]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="publication-header border-t-4 border-primary bg-background">
      <div className="border-b border-border">
        <div className="container-news grid min-h-11 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-1">
          <TodayDate />
          <LanguageSwitcher />
        </div>
      </div>
      <div className="container-news grid grid-cols-[44px_minmax(0,1fr)_44px] items-center gap-2 py-5 sm:gap-5 md:py-7">
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t("menu")}
              className="size-11"
            >
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            aria-describedby={undefined}
            className="w-80 max-w-[88vw] overflow-y-auto p-0"
          >
            <SheetTitle className="border-b-2 border-primary px-5 pb-5 pt-14 font-display text-2xl text-primary">
              {settings?.name_hi ?? t("brandHi")}
            </SheetTitle>
            <NavLinks
              onNavigate={() => setMenuOpen(false)}
              className="flex flex-col px-4 py-3"
              itemClassName="block border-b border-border px-2 py-3 font-semibold hover:text-primary data-[active=true]:text-primary"
            />
            <div className="p-5">
              <LanguageSwitcher />
            </div>
          </SheetContent>
        </Sheet>
        <Link to="/" className="flex min-w-0 flex-col items-center text-center">
          {settings?.logo_url && (
            <img
              src={settings.logo_url}
              alt={settings.name_en}
              className="mb-3 h-12 w-auto max-w-40 object-contain"
              decoding="async"
            />
          )}
          <span className="publication-brand max-w-full font-display text-3xl font-bold leading-tight text-primary sm:text-4xl md:text-5xl">
            {settings?.name_hi ?? t("brandHi")}
          </span>
          <span className="mt-1 max-w-full font-serif text-[10px] font-bold text-navy sm:text-sm">
            {settings?.name_en ?? t("brandEn")}
          </span>
          <span className="mt-2 hidden font-serif text-sm italic text-muted-foreground sm:block">
            {settings?.tagline ?? t("tagline")}
          </span>
        </Link>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={() => setSearchOpen(true)}
          aria-label={t("search")}
          className="size-11"
        >
          <Search className="size-5" />
        </Button>
      </div>
      <nav
        aria-label={lang === "hi" ? "मुख्य नेविगेशन" : "Main navigation"}
        className="border-y-2 border-rule bg-background"
      >
        <NavLinks
          className="container-news flex min-h-12 items-center gap-6 overflow-x-auto whitespace-nowrap [scrollbar-width:thin] sm:gap-8"
          itemClassName="relative block py-3 text-sm font-semibold text-foreground transition-colors hover:text-primary data-[active=true]:text-primary data-[active=true]:after:absolute data-[active=true]:after:inset-x-0 data-[active=true]:after:bottom-0 data-[active=true]:after:h-[3px] data-[active=true]:after:bg-primary"
        />
      </nav>
      <SearchDialog open={searchOpen} onOpenChange={setSearchOpen} />
    </header>
  );
}
