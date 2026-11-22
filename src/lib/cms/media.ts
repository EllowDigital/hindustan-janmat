export const uploadPresets = {
  image: "hj_signed_images_v1",
  video: "hj_signed_videos_v1",
} as const;
export function uploadGuard(type: "image" | "video") {
  return type === "image"
    ? "if (resource_info.bytes > 10485760) { upload_options.allowed_formats = ['hj_rejected']; }"
    : "if (resource_info.bytes > 52428800 || !resource_info.duration || resource_info.duration > 120) { upload_options.allowed_formats = ['hj_rejected']; }";
}
export type MediaChoice = {
  id: string;
  url: string;
  resource_type: string;
  alt_text_hi: string | null;
  alt_text_en: string | null;
  caption_hi: string | null;
  caption_en: string | null;
  credit: string | null;
};
