import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { searchPublication } from "./search.server";

export const listPublished = createServerFn({ method: "GET" })
  .inputValidator(
    z.object({
      q: z.string().max(120).optional(),
      category: z.string().max(100).optional(),
      lang: z.enum(["hi", "en"]).default("hi"),
      state: z.string().max(80).optional(),
      city: z.string().max(80).optional(),
      page: z
        .number()
        .int()
        .min(1)
        .max(Number.MAX_SAFE_INTEGER / 12),
    }),
  )
  .handler(async ({ data }) => {
    const result = await searchPublication({
      page: data.page,
      lang: data.lang,
      ...(data.q?.trim() ? { q: data.q.trim() } : {}),
      ...(data.category ? { category: data.category } : {}),
      ...(data.state ? { state: data.state } : {}),
      ...(data.state && data.city ? { city: data.city } : {}),
    });
    return { articles: result.articles, total: result.total, pageSize: 12, lang: data.lang };
  });
