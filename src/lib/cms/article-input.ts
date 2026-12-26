import { z } from "zod";

/** Accept database ISO offsets, then serialize the same instant as UTC. */
export const publicationTimestamp = z
  .string()
  .datetime({ offset: true })
  .transform((value) => new Date(value).toISOString());

export const articleInputSchema = z.object({
  id: z.string().uuid().nullable(),
  expected_updated_at: z.string().nullable(),
  translation_group_id: z.string().uuid().nullable(),
  language: z.enum(["hi", "en"]),
  title: z.string().trim().min(1).max(500),
  subtitle: z.string().max(500),
  slug: z.string().trim().min(1).max(300),
  excerpt: z.string().max(3000),
  content: z.object({
    version: z.literal(1),
    blocks: z.array(z.record(z.string(), z.unknown())).max(2000),
  }),
  category_id: z.string().uuid(),
  location_scope: z.enum(["none", "state", "city"]),
  location_state: z.string().trim().min(1).max(80).nullable(),
  location_city: z.string().trim().min(1).max(80).nullable(),
  author_id: z.string().uuid().nullable(),
  featured_media_id: z.string().uuid().nullable(),
  social_media_id: z.string().uuid().nullable(),
  status: z.enum(["draft", "in_review", "scheduled", "published", "archived"]),
  is_featured: z.boolean(),
  is_breaking: z.boolean(),
  seo_title: z.string().max(200),
  seo_description: z.string().max(500),
  scheduled_at: publicationTimestamp.nullable(),
  published_at: publicationTimestamp.nullable(),
  tags: z.array(z.string().uuid()).max(50),
  media: z.array(z.string().uuid()).max(100),
});

const fieldLabels: Record<string, string> = {
  title: "Headline",
  subtitle: "Subtitle",
  slug: "Slug",
  excerpt: "Excerpt",
  category_id: "Category",
  location_state: "State",
  location_city: "City",
  seo_title: "SEO title",
  seo_description: "Meta description",
  published_at: "Publication time",
  scheduled_at: "Scheduled time",
  content: "Article content",
};
export function articleValidationMessage(error: z.ZodError): string {
  return [
    ...new Set(
      error.issues.map((issue) => {
        const field = String(issue.path[0] ?? "Article");
        const label = fieldLabels[field] ?? "Article";
        if (field === "scheduled_at" || field === "published_at")
          return `${label}: choose a valid date and time.`;
        if (field === "category_id") return "Category: choose an active category.";
        return `${label}: ${issue.message}`;
      }),
    ),
  ].join(" ");
}
/** datetime-local has no timezone: interpret it in the editor's local timezone. */
export function scheduledPublicationTime(value: string, now = Date.now()): string {
  const date = new Date(value);
  if (!value || !Number.isFinite(date.getTime()) || date.getTime() <= now)
    throw new Error("Choose a future publication time.");
  return date.toISOString();
}
