import { describe, it, expect } from "vitest";
import { canSuggestSeo, seoSuggestionSchema } from "@/lib/cms/seo";
describe("Editor-controlled bilingual SEO", () => {
  it("rejects journalist AI access", () => expect(canSuggestSeo("journalist")).toBe(false));
  it.each(["editor", "admin", "super_admin"] as const)("allows %s AI access", (role) =>
    expect(canSuggestSeo(role)).toBe(true),
  );
  it("requires both Hindi and English suggestions", () =>
    expect(
      seoSuggestionSchema.safeParse({ hi: { title: "शीर्षक", description: "विवरण" } }).success,
    ).toBe(false));
  it("rejects overlong suggestions", () =>
    expect(
      seoSuggestionSchema.safeParse({
        hi: { title: "x".repeat(71), description: "विवरण" },
        en: { title: "Title", description: "Description" },
      }).success,
    ).toBe(false));
});
