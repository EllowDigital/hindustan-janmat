import { describe, expect, it } from "vitest";
import {
  articleInputSchema,
  articleValidationMessage,
  publicationTimestamp,
  scheduledPublicationTime,
} from "@/lib/cms/article-input";

describe("Publication date compatibility", () => {
  it("accepts a saved database offset timestamp on article updates", () => {
    expect(publicationTimestamp.parse("2026-12-25T10:57:00.682+00:00")).toBe(
      "2026-12-25T10:57:00.682Z",
    );
  });
  it("preserves the instant for non-UTC offsets", () => {
    expect(publicationTimestamp.parse("2026-12-25T16:27:00.682+05:30")).toBe(
      "2026-12-25T10:57:00.682Z",
    );
  });
  it("accepts existing UTC values", () => {
    expect(publicationTimestamp.parse("2026-12-25T10:57:00.682Z")).toBe("2026-12-25T10:57:00.682Z");
  });
  it.each(["not-a-date", "2026-02-30T10:00:00Z", "2026-12-25T10:57:00"])(
    "rejects invalid or timezone-free publication timestamps: %s",
    (value) => {
      expect(publicationTimestamp.safeParse(value).success).toBe(false);
    },
  );
  it("allows articles without a publication timestamp", () => {
    expect(publicationTimestamp.nullable().parse(null)).toBeNull();
  });
  it.each(["", "not-a-date", "2026-12-24T10:00"])(
    "rejects missing, malformed or past scheduled times: %s",
    (value) => {
      expect(() => scheduledPublicationTime(value, Date.parse("2026-12-26T00:00:00Z"))).toThrow(
        "Choose a future publication time.",
      );
    },
  );
  it("converts a future local schedule to an ISO timestamp", () => {
    const value = "2027-01-01T12:30";
    expect(scheduledPublicationTime(value, Date.parse("2026-12-26T00:00:00Z"))).toBe(
      new Date(value).toISOString(),
    );
  });
  it("reports invalid publication dates without exposing the schema JSON", () => {
    const result = articleInputSchema
      .pick({ published_at: true })
      .safeParse({ published_at: "bad" });
    expect(result.success).toBe(false);
    if (!result.success)
      expect(articleValidationMessage(result.error)).toBe(
        "Publication time: choose a valid date and time.",
      );
  });
});
