import { z } from "zod";
import type { StaffRole } from "./permissions";
export const seoSuggestionSchema = z.object({
  hi: z.object({ title: z.string().max(70), description: z.string().max(170) }),
  en: z.object({ title: z.string().max(70), description: z.string().max(170) }),
});

export function canSuggestSeo(role: StaffRole) {
  return role !== "journalist";
}
