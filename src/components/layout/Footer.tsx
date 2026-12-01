import { Link } from "@tanstack/react-router";
import { categories, type CategorySlug } from "@/data/news";
import { useLang } from "@/lib/i18n";
import { useQuery } from "@tanstack/react-query";
import { publicationOptions } from "@/data/publication";

const sectionSlugs: CategorySlug[] = [
  "national",
  "politics",
  "business",
  "technology",
  "education",
  "sports",
  "entertainment",
];
const citySlugs: CategorySlug[] = ["uttar-pradesh", "lucknow", "kanpur"];

export function Footer() {
  const { t, lang } = useLang();
  const settings = useQuery(publicationOptions(lang)).data?.settings;
  const col = (title: string, slugs: CategorySlug[]) => (
    <div>
      <h3 className="mb-3 border-b border-navy-foreground/20 pb-2 font-sans text-xs font-bold uppercase tracking-widest text-navy-foreground/60">
        {title}
      </h3>
      <ul className="space-y-2 text-sm">
        {slugs.map((s) => (
          <li key={s}>
            <Link
              to="/category/$slug"
              params={{ slug: s }}
              className="hover:text-primary-foreground hover:underline"
            >
              {categories[s].label[lang]}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
  return (
    <footer className="mt-16 border-t-4 border-primary bg-navy text-navy-foreground">
      <div className="container-news grid gap-10 py-12 md:grid-cols-4">
        <div className="md:col-span-2">
          <Link to="/" className="font-display text-3xl font-bold">
            {settings?.name_hi ?? t("brandHi")}
          </Link>
          <p className="mt-1 font-serif text-xs font-bold tracking-[0.35em] text-navy-foreground/70">
            {settings?.name_en ?? t("brandEn")}
          </p>
          <p className="mt-4 font-serif italic">{settings?.tagline ?? t("tagline")}</p>
          <p className="mt-3 max-w-md text-sm text-navy-foreground/70">
            {settings?.footer || t("footerAbout")}
          </p>
          {settings?.contact_email && (
            <a className="mt-3 block text-sm" href={`mailto:${settings.contact_email}`}>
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
        {col(t("sections"), sectionSlugs)}
        {col(t("cities"), citySlugs)}
      </div>
      <div className="border-t border-navy-foreground/15">
        <div className="container-news flex flex-col gap-2 py-4 text-xs text-navy-foreground/60 md:flex-row md:justify-between">
          <span>
            © 2026 {t("brandEn")}. {t("rights")}
          </span>
          <Link to="/admin/login" className="hover:underline">
            {lang === "hi" ? "स्टाफ प्रवेश" : "Staff sign in"}
          </Link>
          <Link to="/contact" className="hover:underline">
            {lang === "hi" ? "संपर्क करें" : "Contact"}
          </Link>
        </div>
      </div>
    </footer>
  );
}
