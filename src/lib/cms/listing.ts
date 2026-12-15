import { z } from "zod";

export const articleStatusLabels: Record<string, string> = {
  draft: "Draft",
  in_review: "In review",
  scheduled: "Scheduled",
  published: "Published",
  archived: "Archived",
};
export const articleStatuses = [
  "draft",
  "in_review",
  "scheduled",
  "published",
  "archived",
] as const;

export const articleListSearchSchema = z.object({
  q: z.string().default("").catch(""),
  status: z.string().default("").catch(""),
  language: z.string().default("").catch(""),
  page: z.number().default(1).catch(1),
});
export type ArticleListFilters = z.infer<typeof articleListSearchSchema>;
export function normalizeArticleFilters(filters: ArticleListFilters): ArticleListFilters {
  return {
    q: filters.q.slice(0, 120),
    status: articleStatuses.some((s) => s === filters.status) ? filters.status : "",
    language: filters.language === "hi" || filters.language === "en" ? filters.language : "",
    page: Number.isFinite(filters.page)
      ? Math.min(10001, Math.max(1, Math.floor(filters.page)))
      : 1,
  };
}

export function applyArticleFilters<T extends { eq: (column: string, value: string) => T }>(
  query: T,
  filters: { status?: string; language?: string },
): T {
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.language) query = query.eq("language", filters.language);
  return query;
}

export function recordLabel(row: Record<string, unknown>): string {
  return String(
    row["title"] ??
      row["name_hi"] ??
      row["text_hi"] ??
      row["subject"] ??
      row["full_name"] ??
      row["cloudinary_public_id"] ??
      row["setting_key"] ??
      row["action"] ??
      row["view_date"] ??
      row["id"] ??
      "Record",
  );
}

export function localDateTime(value: unknown): string {
  if (!value) return "";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return "";
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 16);
}
