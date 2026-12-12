import { describe, it, expect } from "vitest";
import {
  getLatest,
  getFeatured,
  searchArticles,
  getBySlug,
  getByCategory,
  type Article,
} from "@/data/news";
describe("Production publication defaults", () => {
  it("never supplies sample news when no source is passed", () => {
    expect(getLatest()).toEqual([]);
    expect(getFeatured()).toEqual([]);
    expect(getByCategory("national")).toEqual([]);
    expect(searchArticles("संसद")).toEqual([]);
    expect(getBySlug("sansad-sheetkalin-satra-arthvyavastha-bahas")).toBeUndefined();
  });
  it("never fills an empty publication with sample reporting", () =>
    expect(getLatest(8, [])).toEqual([]));
  it("never invents featured news for an empty publication", () =>
    expect(getFeatured([])).toEqual([]));
  it("cannot find demo slugs in an empty publication", () =>
    expect(getBySlug("sansad-sheetkalin-satra-arthvyavastha-bahas", [])).toBeUndefined());
  it("does not return sample search results for empty records", () =>
    expect(searchArticles("संसद", [])).toEqual([]));
  it("keeps newly created category slugs searchable and filterable", () => {
    const article: Article = {
      id: "category-test",
      slug: "test",
      lang: "hi",
      title: "समाचार",
      excerpt: "",
      body: [],
      category: "environment",
      tags: ["environment"],
      image: "",
      imageAlt: "",
      author: "",
      location: "",
      publishedAt: "2026-01-01T00:00:00Z",
      readMins: 1,
      views: 0,
    };
    expect(getByCategory("environment", 10, [article]).map((a) => a.id)).toEqual(["category-test"]);
    expect(searchArticles("environment", [article]).map((a) => a.id)).toEqual(["category-test"]);
    expect(getByCategory("sports", 10, [article])).toEqual([]);
    expect(getByCategory("environment", 10, [{ ...article, tags: [] }]).map((a) => a.id)).toEqual([
      "category-test",
    ]);
    expect(getByCategory("sports", 10, [{ ...article, tags: ["sports"] }])).toEqual([]);
  });
});
