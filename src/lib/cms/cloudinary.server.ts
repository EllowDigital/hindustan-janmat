import { validateMedia } from "./permissions";
export function cloudinaryConfig() {
  const cloud = process.env["CLOUDINARY_CLOUD_NAME"];
  const key = process.env["CLOUDINARY_API_KEY"];
  const secret = process.env["CLOUDINARY_API_SECRET"];
  if (!cloud || !key || !secret) throw new Error("Cloudinary configuration is missing.");
  return { cloud, key, secret };
}
export async function cloudinarySignature(
  params: Record<string, string | number | boolean>,
  secret: string,
) {
  const canonical = Object.entries(params)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, value]) => `${key}=${value}`)
    .join("&");
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(canonical + secret),
  );
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}
export async function providerAsset(publicId: string, type: "image" | "video") {
  const config = cloudinaryConfig();
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${encodeURIComponent(config.cloud)}/resources/${type}/authenticated/${encodeURIComponent(publicId)}`,
    { headers: { Authorization: `Basic ${btoa(`${config.key}:${config.secret}`)}` } },
  );
  if (!response.ok) throw new Error("Cloudinary could not verify this upload.");
  const value = (await response.json()) as {
    asset_id: string;
    public_id: string;
    resource_type: string;
    type: string;
    secure_url: string;
    format: string;
    version: number;
    bytes: number;
    width: number;
    height: number;
    duration?: number;
  };
  if (
    value.public_id !== publicId ||
    value.resource_type !== type ||
    value.type !== "authenticated" ||
    !validateMedia(type, value.bytes, value.duration ?? 0) ||
    !["jpg", "jpeg", "png", "webp", "avif", "mp4", "webm", "mov"].includes(value.format)
  )
    throw new Error("Uploaded asset does not match the permitted format, size or duration.");
  return value;
}
