import { describe, expect, it } from "vitest";
import { getSectionLinks } from "@/data/navigation";

describe("Real publication sections", () => {
  it("never supplies template sections when the CMS has no categories", () => {
    expect(getSectionLinks([], "hi")).toEqual([]);
    expect(getSectionLinks([], "en")).toEqual([]);
  });
  it("uses only saved slugs including custom categories in both languages", () => {
    const sections = [
      { id: "desk", slug: "public-interest", name_hi: "जनहित", name_en: "Public interest" },
    ];
    for (const lang of ["hi", "en"] as const) {
      expect(getSectionLinks(sections, lang).map((link) => link.slug)).toEqual(["public-interest"]);
    }
  });
  it("preserves supplied section order without duplicating Latest or a section", () => {
    const sections = [
      { id: "one", slug: "city-desk", name_hi: "शहर", name_en: "City" },
      { id: "two", slug: "latest", name_hi: "ताज़ा", name_en: "Latest" },
      { id: "three", slug: "city-desk", name_hi: "शहर", name_en: "City" },
      { id: "four", slug: "rural-desk", name_hi: "गाँव", name_en: "Rural" },
    ];
    expect(getSectionLinks(sections, "hi").map((link) => link.slug)).toEqual([
      "city-desk",
      "rural-desk",
    ]);
  });
});
