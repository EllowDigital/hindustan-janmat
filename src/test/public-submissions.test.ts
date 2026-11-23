import { describe, expect, it } from "vitest";
import { contactSchema, plausibleSubmission } from "@/lib/public-submissions";
describe("Public contact safeguards", () => {
  it("rejects messages shorter than ten characters", () =>
    expect(
      contactSchema.safeParse({
        name: "Reader",
        email: "reader@example.com",
        subject: "News",
        message: "short",
        startedAt: 1000,
      }).success,
    ).toBe(false));
  it("rejects invalid email addresses", () =>
    expect(
      contactSchema.safeParse({
        name: "Reader",
        email: "invalid",
        subject: "News",
        message: "A valid message",
        startedAt: 1000,
      }).success,
    ).toBe(false));
  it("requires three seconds before submission", () => {
    expect(plausibleSubmission(1000, 3999)).toBe(false);
    expect(plausibleSubmission(1000, 4000)).toBe(true);
  });
  it("expires submission after one day", () =>
    expect(plausibleSubmission(1000, 86401001)).toBe(false));
});
