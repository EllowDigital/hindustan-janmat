import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { getEditorialArticle } from "@/lib/cms/articles.functions";
import { RichEditor } from "./RichEditor";
import type { JSONContent } from "@tiptap/react";
export function ArticlePreview({ id }: { id: string }) {
  const get = useServerFn(getEditorialArticle);
  const query = useQuery({
    queryKey: ["editorial-article", id],
    queryFn: () => get({ data: { id } }),
    retry: false,
  });
  if (query.error) return <p role="alert">Article unavailable.</p>;
  if (!query.data) return <p>Loading…</p>;
  const a = query.data.article;
  const body = a.content as { blocks?: JSONContent[] };
  return (
    <article className="max-w-4xl mx-auto p-6">
      <Link to="/admin/articles/$id/edit" params={{ id }} className="text-primary">
        ← Edit article
      </Link>
      <p className="my-5 text-muted-foreground">
        Private preview · {a.status.replace("_", " ")} · {a.language.toUpperCase()}
      </p>
      <h1 className="text-4xl leading-tight">{a.title}</h1>
      <p className="my-5 text-xl text-muted-foreground">{a.excerpt}</p>
      <RichEditor
        value={{ type: "doc", content: body.blocks ?? [] }}
        onChange={() => {}}
        readOnly
      />
    </article>
  );
}
