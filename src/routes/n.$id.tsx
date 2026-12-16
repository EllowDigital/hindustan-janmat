import { createFileRoute, notFound, redirect } from "@tanstack/react-router";
import { getPermalink } from "@/data/publication.functions";
import { isShareId } from "@/lib/share";

/** Permanent share address: /n/<story id> always opens the story, whatever its current slug. */
export const Route = createFileRoute("/n/$id")({
  loader: async ({ params }) => {
    if (!isShareId(params.id)) throw notFound();
    const target = await getPermalink({ data: { id: params.id } });
    if (!target) throw notFound();
    throw redirect({
      to: "/article/$slug",
      params: { slug: target.slug },
      search: { lang: target.lang },
      statusCode: 301,
    });
  },
  head: () => ({
    meta: [
      { title: "हिन्दुस्तान जनमत | Hindustan Janmat" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: () => null,
});
