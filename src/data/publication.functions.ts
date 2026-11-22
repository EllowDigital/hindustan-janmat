import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { readPublication } from "./publication.server";
export const getPublication = createServerFn({ method: "GET" }).handler(async () =>
  readPublication(),
);
export const getPublishedArticle = createServerFn({ method: "GET" })
  .inputValidator(
    z.object({ slug: z.string().min(1).max(300), lang: z.enum(["hi", "en"]).optional() }),
  )
  .handler(async ({ data }) => {
    const result = await readPublication({
      slug: data.slug,
      ...(data.lang ? { lang: data.lang } : {}),
    });
    return (
      result.articles.find((a) => a.lang === (data.lang ?? "hi")) ?? result.articles[0] ?? null
    );
  });
