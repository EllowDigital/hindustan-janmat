import type { Lang } from "@/lib/translations";

type Section = { id: string; slug: string; name_hi: string; name_en: string };
export type SectionLink = { slug: string; label: string };

/** Only the active sections returned by the publication query belong in public navigation. */
export function getSectionLinks(sections: readonly Section[], lang: Lang): SectionLink[] {
  const seen = new Set(["latest"]);
  return sections.flatMap((section) => {
    if (!section.slug || seen.has(section.slug)) return [];
    seen.add(section.slug);
    return [{ slug: section.slug, label: lang === "hi" ? section.name_hi : section.name_en }];
  });
}
