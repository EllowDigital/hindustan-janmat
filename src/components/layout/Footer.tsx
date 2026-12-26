import { Link } from "@tanstack/react-router";
import { getSectionLinks } from "@/data/navigation";
import { useLang } from "@/lib/use-lang";
import { useQuery } from "@tanstack/react-query";
import { publicationOptions } from "@/data/publication";

export function Footer() {
  const { t, lang } = useLang();
  const publication = useQuery(publicationOptions(lang)).data;
  const settings = publication?.settings;
  const sections = getSectionLinks(publication?.categories ?? [], lang);
  return (
    <footer className="mt-12 border-t-4 border-primary bg-navy text-navy-foreground">
      <div className="container-news grid gap-8 py-10 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] md:gap-16">
        <div className="min-w-0">
          <Link to="/" className="font-display text-3xl font-bold">
            {settings?.name_hi ?? t("brandHi")}
          </Link>
          <p className="mt-2 font-serif text-xs font-bold text-navy-foreground/70">
            {settings?.name_en ?? t("brandEn")}
          </p>
          <p className="mt-4 font-serif italic">{settings?.tagline ?? t("tagline")}</p>
          <p className="mt-3 max-w-md text-sm text-navy-foreground/70">
            {settings?.footer || t("footerAbout")}
          </p>
          {settings?.contact_email && (
            <a className="mt-3 block break-all text-sm" href={`mailto:${settings.contact_email}`}>
              {settings.contact_email}
            </a>
          )}
          {settings?.contact_phone && <p className="mt-2 text-sm">{settings.contact_phone}</p>}
          {settings?.address && <p className="mt-2 text-sm">{settings.address}</p>}
          <div className="mt-4 flex flex-wrap gap-4">
            {Object.entries(settings?.social_links ?? {}).map(([name, url]) => (
              <a
                key={name}
                href={url}
                rel="noopener noreferrer"
                target="_blank"
                className="text-sm capitalize hover:underline"
              >
                {name}
              </a>
            ))}
          </div>
        </div>
        <nav
          aria-label={lang === "hi" ? "फ़ुटर नेविगेशन" : "Footer navigation"}
          className="min-w-0"
        >
          <h3 className="mb-4 border-b border-navy-foreground/20 pb-3 font-sans text-sm font-semibold">
            {t("sections")}
          </h3>
          <ul className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
            <li>
              <Link to="/" className="hover:underline">
                {t("nav_home")}
              </Link>
            </li>
            <li>
              <Link to="/category/$slug" params={{ slug: "latest" }} className="hover:underline">
                {t("nav_latest")}
              </Link>
            </li>
            {sections.map((section) => (
              <li key={section.slug} className="min-w-0 break-words">
                <Link
                  to="/category/$slug"
                  params={{ slug: section.slug }}
                  className="hover:underline"
                >
                  {section.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="border-t border-navy-foreground/15">
        <div className="container-news flex flex-col gap-3 py-4 text-xs text-navy-foreground/70 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <span>
            © 2026 {settings?.name_en ?? t("brandEn")}. {t("rights")}
          </span>
          <div className="flex gap-5">
            <Link to="/contact" className="hover:underline">
              {lang === "hi" ? "संपर्क करें" : "Contact"}
            </Link>
            <Link to="/admin/login" className="hover:underline">
              {lang === "hi" ? "स्टाफ प्रवेश" : "Staff sign in"}
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
