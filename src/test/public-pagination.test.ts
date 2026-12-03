import { describe, it, expect, vi, beforeEach } from "vitest";
const fixture = vi.hoisted(() => ({
  from: 0,
  to: 0,
  term: "",
  records: Array.from({ length: 110 }, (_, i) => ({
    id: `story-${i}`,
    slug: `story-${i}`,
    language: "en",
    title: `Story ${i}`,
    excerpt: "Published article",
    content: { blocks: [] },
    category_id: "cat",
    author_id: null,
    featured_media_id: null,
    social_media_id: null,
    translation_group_id: `group-${i}`,
    published_at: "2026-01-01T00:00:00Z",
    is_featured: false,
    is_breaking: false,
    seo_title: null,
    seo_description: null,
  })),
}));
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({
    from: (table: string) => {
      const chain = {
        select: () => chain,
        eq: () => chain,
        lte: () => chain,
        order: () => chain,
        limit: () => chain,
        in: () => chain,
        maybeSingle: () => Promise.resolve({ data: null, error: null }),
        range: (from: number, to: number) => {
          fixture.from = from;
          fixture.to = to;
          return chain;
        },
        textSearch: (_field: string, term: string) => {
          fixture.term = term;
          return chain;
        },
        then: (resolve: (value: unknown) => unknown) =>
          resolve({
            error: table === "articles" && fixture.from >= 110 ? { code: "PGRST103" } : null,
            data:
              table === "articles"
                ? fixture.records.slice(fixture.from, fixture.to + 1)
                : table === "categories"
                  ? [{ id: "cat", slug: "national", name_hi: "देश", name_en: "National" }]
                  : [],
            count: table === "articles" ? 110 : 0,
          }),
      };
      return chain;
    },
  }),
}));
import { readPublication } from "@/data/publication.server";
describe("Complete published-news pagination", () => {
  beforeEach(() => {
    vi.stubEnv("SUPABASE_URL", "https://test.example");
    vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "public-test");
    fixture.term = "";
  });
  it("returns stories beyond the former latest-100 boundary", async () => {
    const page = await readPublication({ page: 9, pageSize: 12 });
    expect(fixture.from).toBe(96);
    expect(page.articles.map((a) => a.id)).toContain("story-107");
    expect(page.total).toBe(110);
  });
  it("reads the last page without repeating prior rows", async () => {
    const page = await readPublication({ page: 10, pageSize: 12 });
    expect(page.articles.map((a) => a.id)).toEqual(["story-108", "story-109"]);
    expect(page.truncated).toBe(false);
  });
  it("searches the complete indexed article text before pagination", async () => {
    await readPublication({ q: "library", page: 2, pageSize: 12 });
    expect(fixture.term).toBe("library");
    expect(fixture.from).toBe(12);
  });
  it("handles a database out-of-range response without losing the total", async () => {
    const page = await readPublication({ page: 100, pageSize: 12 });
    expect(page.articles).toEqual([]);
    expect(page.total).toBe(110);
  });
});
