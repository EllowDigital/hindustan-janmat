import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { resolvePublishedId } from "@/data/publication.server";

const state = vi.hoisted(() => {
  const end = vi.fn();
  const query = { select: vi.fn(), eq: vi.fn(), lte: vi.fn(), maybeSingle: end };
  return { end, query, from: vi.fn() };
});
vi.mock("@supabase/supabase-js", () => ({
  createClient: () => ({ from: state.from }),
}));
vi.mock("@/lib/cms/cloudinary.server", () => ({ mediaDeliveryUrl: vi.fn() }));

beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "https://example.invalid");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "test-publishable-placeholder");
  state.from.mockReturnValue(state.query);
  state.query.select.mockReturnValue(state.query);
  state.query.eq.mockReturnValue(state.query);
  state.query.lte.mockReturnValue(state.query);
});
afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllEnvs();
});

describe("Public article id resolution", () => {
  it("opens the current slug and original language after an editor renames a story", async () => {
    state.end.mockResolvedValue({
      data: { slug: "updated-headline", language: "en" },
      error: null,
    });
    expect(await resolvePublishedId("article-id")).toEqual({
      slug: "updated-headline",
      lang: "en",
    });
    expect(state.query.eq).toHaveBeenCalledWith("id", "article-id");
  });
  it("only resolves stories whose publication time has arrived", async () => {
    state.end.mockResolvedValue({ data: null, error: null });
    expect(await resolvePublishedId("article-id")).toBeNull();
    expect(state.query.eq).toHaveBeenCalledWith("status", "published");
    expect(state.query.lte).toHaveBeenCalledWith("published_at", expect.any(String));
  });
  it("does not disguise a service failure as an available story", async () => {
    state.end.mockResolvedValue({ data: null, error: { message: "failure" } });
    await expect(resolvePublishedId("article-id")).rejects.toThrow(
      "Published news could not be loaded.",
    );
  });
});
