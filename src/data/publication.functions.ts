import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { readPublication, resolvePublishedId } from "./publication.server";
export const getPublication = createServerFn({ method: "GET" })
  .inputValidator(z.object({ lang: z.enum(["hi", "en"]).default("hi") }))
  .handler(async ({ data }) => readPublication({ lang: data.lang }));
export const getPublishedArticle = createServerFn({ method: "GET" })
  .inputValidator(
    z.object({ slug: z.string().min(1).max(300), lang: z.enum(["hi", "en"]).optional() }),
  )
  .handler(async ({ data }) => {
    const result = await readPublication({
      slug: data.slug,
      ...(data.lang ? { lang: data.lang } : {}),
    });
    const article =
      result.articles.find((a) => a.lang === (data.lang ?? "hi")) ?? result.articles[0] ?? null;
    if (!article?.translationGroup) return article;
    const group = await readPublication({ group: article.translationGroup });
    return group.articles.find((a) => a.id === article.id) ?? article;
  });
export const getPermalink = createServerFn({ method: "GET" })
  .inputValidator(z.object({ id: z.string().uuid() }))
  .handler(async ({ data }) => resolvePublishedId(data.id));
