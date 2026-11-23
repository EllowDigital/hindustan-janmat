import { validateMedia } from "./permissions";
import { uploadGuard, uploadPresets } from "./media";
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
    (type === "video" && (!value.duration || value.duration <= 0)) ||
    !(type === "image" ? ["jpg", "jpeg", "png", "webp", "avif"] : ["mp4", "webm", "mov"]).includes(
      value.format,
    ) ||
    !Number.isSafeInteger(value.version) ||
    !value.asset_id ||
    value.width <= 0 ||
    value.height <= 0
  )
    throw new Error("Uploaded asset does not match the permitted format, size or duration.");
  return value;
}

export async function verifyUploadPreset(type: "image" | "video") {
  const config = cloudinaryConfig();
  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${config.cloud}/upload_presets/${uploadPresets[type]}`,
    {
      headers: { Authorization: `Basic ${btoa(`${config.key}:${config.secret}`)}` },
    },
  );
  if (!response.ok) throw new Error("Secure upload preset is unavailable.");
  const preset = (await response.json()) as {
    unsigned?: boolean;
    settings?: { eval?: string; type?: string; overwrite?: boolean };
  };
  if (
    preset.unsigned !== false ||
    preset.settings?.eval !== uploadGuard(type) ||
    preset.settings.type !== "authenticated" ||
    preset.settings.overwrite !== false
  ) {
    throw new Error("Cloudinary upload restrictions require configuration.");
  }
}

// Signed CDN delivery, not the bandwidth-expensive private download API.
// Call only after an RLS-protected record lookup or a published anonymous lookup.
export async function mediaDeliveryUrl(
  asset: { secure_url: string; resource_type: string },
  width = 1200,
) {
  const config = cloudinaryConfig();
  const source = new URL(asset.secure_url);
  if (source.hostname !== "res.cloudinary.com") throw new Error("Invalid media origin.");
  const prefix = `/${config.cloud}/${asset.resource_type}/`;
  if (!source.pathname.startsWith(prefix)) throw new Error("Invalid media account.");
  const rest = source.pathname.slice(prefix.length);
  const match = /^(authenticated|upload)\/(?:s--[A-Za-z0-9_-]+--\/)?v(\d+)\/(.+)$/.exec(rest);
  if (!match?.[1] || !match[2] || !match[3]) throw new Error("Invalid media identity.");
  const transformation =
    asset.resource_type === "image" ? `c_limit,w_${width},f_auto,q_auto` : "q_auto";
  const publicId = decodeURIComponent(match[3]);
  const digest = await crypto.subtle.digest(
    "SHA-1",
    new TextEncoder().encode(`${transformation}/${publicId}${config.secret}`),
  );
  const signature = btoa(String.fromCharCode(...new Uint8Array(digest)))
    .slice(0, 8)
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  return `https://res.cloudinary.com/${config.cloud}/${asset.resource_type}/${match[1]}/s--${signature}--/${transformation}/v${match[2]}/${match[3]}`;
}
