import { z } from "zod";
export const contactSchema = z.object({
  name: z.string().trim().min(1).max(200),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(1).max(300),
  message: z.string().trim().min(10).max(5000),
  website: z.string().max(200).default(""),
  startedAt: z.number().int().positive(),
});
export function plausibleSubmission(startedAt: number, now: number) {
  return now - startedAt >= 3000 && now - startedAt <= 86400000;
}
