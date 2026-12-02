import { z } from "zod";
export const publicationSchema = z.object({
  logo_media_id: z.string().uuid().nullable().default(null),
  favicon_media_id: z.string().uuid().nullable().default(null),
  social_links: z
    .record(
      z.string(),
      z
        .string()
        .url()
        .refine((value) => value.startsWith("https://")),
    )
    .default({}),
  name_hi: z.string().min(1).max(200),
  name_en: z.string().min(1).max(200),
  tagline: z.string().max(300),
  contact_email: z.union([z.string().email(), z.literal("")]),
  contact_phone: z.string().max(50),
  address: z.string().max(1000),
  default_language: z.enum(["hi", "en"]),
  seo_description: z.string().max(500),
  footer: z.string().max(2000),
});
