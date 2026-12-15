import { describe, expect, it, vi } from "vitest";
import {
  applyArticleFilters,
  articleListSearchSchema,
  normalizeArticleFilters,
} from "@/lib/cms/listing";

describe("Article list filters", () => {
  it("keeps a valid status, language and page from a shared URL", () => {
    expect(
      normalizeArticleFilters(
        articleListSearchSchema.parse({
          status: "in_review",
          language: "hi",
          page: 3,
          q: "Lucknow",
        }),
      ),
    ).toEqual({ status: "in_review", language: "hi", page: 3, q: "Lucknow" });
  });
  it("bounds invalid pagination and ignores unsupported filters", () => {
    expect(
      normalizeArticleFilters({ status: "deleted", language: "xx", page: -5, q: "x".repeat(130) }),
    ).toEqual({ status: "", language: "", page: 1, q: "x".repeat(120) });
    expect(normalizeArticleFilters({ status: "", language: "", page: Infinity, q: "" }).page).toBe(
      1,
    );
  });
  it("applies status and language to the article query, not just visible rows", () => {
    const query = { eq: vi.fn() };
    query.eq.mockReturnValue(query);
    expect(applyArticleFilters(query, { status: "draft", language: "en" })).toBe(query);
    expect(query.eq.mock.calls).toEqual([
      ["status", "draft"],
      ["language", "en"],
    ]);
  });
  it("adds no constraints for an unfiltered article list", () => {
    const query = { eq: vi.fn() };
    expect(applyArticleFilters(query, { status: "", language: "" })).toBe(query);
    expect(query.eq).not.toHaveBeenCalled();
  });
});
