import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { searchPublication } from "./search.server";

export const listPublished = createServerFn({ method: "GET" })
  .inputValidator(
    z.object({
      q: z.string().max(120).optional(),
      category: z.string().max(100).optional(),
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
      ...(data.q?.trim() ? { q: data.q.trim() } : {}),
      ...(data.category ? { category: data.category } : {}),
    });
    return { articles: result.articles, total: result.total, pageSize: 12 };
  });
