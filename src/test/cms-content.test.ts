import { describe, expect, it } from "vitest";
import { validateContent } from "@/lib/cms/content";
describe("Editorial content validation", () => {
  it("rejects executable links", () =>
    expect(() =>
      validateContent([
        {
          type: "text",
          text: "bad",
          marks: [{ type: "link", attrs: { href: "javascript:alert(1)" } }],
        },
      ]),
    ).toThrow());
  it("rejects unmanaged images", () =>
    expect(() =>
      validateContent([{ type: "image", attrs: { src: "https://example.com/x.jpg" } }]),
    ).toThrow());
  it("extracts normalized media usage", () =>
    expect(
      validateContent([
        {
          type: "image",
          attrs: {
            mediaId: "11111111-1111-4111-8111-111111111111",
            src: "https://res.cloudinary.com/demo/image.jpg",
          },
        },
      ]),
    ).toEqual(["11111111-1111-4111-8111-111111111111"]));
});
