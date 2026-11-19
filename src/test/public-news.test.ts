import { describe, it, expect } from "vitest";
import { getLatest, getFeatured, searchArticles, getBySlug } from "@/data/news";
describe("Production publication defaults", () => {
  it("never fills an empty publication with sample reporting", () =>
    expect(getLatest(8, [])).toEqual([]));
  it("never invents featured news for an empty publication", () =>
    expect(getFeatured([])).toEqual([]));
  it("cannot find demo slugs in an empty publication", () =>
    expect(getBySlug("sansad-sheetkalin-satra-arthvyavastha-bahas", [])).toBeUndefined());
  it("does not return sample search results for empty records", () =>
    expect(searchArticles("संसद", [])).toEqual([]));
});
