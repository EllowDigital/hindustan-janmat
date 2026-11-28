import { describe, expect, it } from "vitest";
import { mediaDeliveryUrl } from "@/lib/cms/cloudinary.server";
import { uploadGuard } from "@/lib/cms/media";
describe("Cloudinary delivery and upload boundaries", () => {
  function allowed(type: "image" | "video", bytes: number, duration = 1) {
    const options: { allowed_formats?: string[] } = {};
    new Function("resource_info", "upload_options", uploadGuard(type))(
      { bytes, duration },
      options,
    );
    return options.allowed_formats?.[0] !== "hj_rejected";
  }
  it("enforces the ten-megabyte image boundary", () => {
    expect(allowed("image", 10485760)).toBe(true);
    expect(allowed("image", 10485761)).toBe(false);
  });
  it("enforces the fifty-megabyte video boundary", () => {
    expect(allowed("video", 52428800)).toBe(true);
    expect(allowed("video", 52428801)).toBe(false);
  });
  it("enforces the 120-second video boundary", () => {
    expect(allowed("video", 100, 120)).toBe(true);
    expect(allowed("video", 100, 120.1)).toBe(false);
  });
  it("accepts provider-returned signed original URLs and builds an optimized delivery URL", async () => {
    const original = {
      cloud: process.env["CLOUDINARY_CLOUD_NAME"],
      key: process.env["CLOUDINARY_API_KEY"],
      secret: process.env["CLOUDINARY_API_SECRET"],
    };
    process.env["CLOUDINARY_CLOUD_NAME"] = "test-cloud";
    process.env["CLOUDINARY_API_KEY"] = "test-key";
    process.env["CLOUDINARY_API_SECRET"] = "test-secret";
    try {
      const url = await mediaDeliveryUrl(
        {
          secure_url:
            "https://res.cloudinary.com/test-cloud/image/authenticated/s--previous--/v1/hindustan-janmat/articles/images/test.png",
          resource_type: "image",
        },
        600,
      );
      expect(url).toMatch(
        /^https:\/\/res\.cloudinary\.com\/test-cloud\/image\/authenticated\/s--[A-Za-z0-9_-]{8}--\/c_limit,w_600,f_auto,q_auto\/v1\/hindustan-janmat\/articles\/images\/test.png$/,
      );
    } finally {
      for (const [name, value] of Object.entries({
        CLOUDINARY_CLOUD_NAME: original.cloud,
        CLOUDINARY_API_KEY: original.key,
        CLOUDINARY_API_SECRET: original.secret,
      })) {
        if (value === undefined) delete process.env[name];
        else process.env[name] = value;
      }
    }
  });
});
