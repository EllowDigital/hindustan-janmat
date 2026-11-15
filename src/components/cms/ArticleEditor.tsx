import { useState } from "react";
import type { JSONContent } from "@tiptap/react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { articleOptions, saveArticle } from "@/lib/cms/articles.functions";
import { RichEditor } from "./RichEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

export function ArticleEditor() {
  const optionsFn = useServerFn(articleOptions);
  const saveFn = useServerFn(saveArticle);
  const options = useQuery({
    queryKey: ["article-options"],
    queryFn: () => optionsFn(),
    retry: false,
  });
  const [language, setLanguage] = useState<"hi" | "en">("hi");
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [excerpt, setExcerpt] = useState("");
  const [category, setCategory] = useState("");
  const [author, setAuthor] = useState("");
  const [content, setContent] = useState<JSONContent>({
    type: "doc",
    content: [{ type: "paragraph" }],
  });
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [id, setId] = useState<string | null>(null);
  async function save(status: "draft" | "in_review") {
    setPending(true);
    setMessage("");
    try {
      const result = await saveFn({
        data: {
          id,
          expected_updated_at: null,
          translation_group_id: null,
          language,
          title,
          subtitle: "",
          slug,
          excerpt,
          content: { version: 1, blocks: (content.content ?? []) as Record<string, unknown>[] },
          category_id: category,
          author_id: author || null,
          featured_media_id: null,
          social_media_id: null,
          status,
          is_featured: false,
          is_breaking: false,
          seo_title: title,
          seo_description: excerpt,
          scheduled_at: null,
          published_at: null,
          tags: [],
          media: [],
        },
      });
      setId(result.id);
      setMessage("Article saved.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Save failed.");
    } finally {
      setPending(false);
    }
  }
  return (
    <main className="mx-auto max-w-5xl p-6 md:p-10">
      <Link to="/admin" className="text-primary text-sm">
        ← Newsroom
      </Link>
      <h1 className="my-6 text-3xl">Write news</h1>
      {options.error ? (
        <p role="alert">Sign in with an active staff account to write news.</p>
      ) : (
        <div className="space-y-5">
          <div>
            <Label>Article language</Label>
            <select
              className="ml-4 border border-border bg-background p-2"
              value={language}
              onChange={(e) => setLanguage(e.target.value === "en" ? "en" : "hi")}
            >
              <option value="hi">हिन्दी</option>
              <option value="en">English</option>
            </select>
          </div>
          <div>
            <Label htmlFor="headline">Headline</Label>
            <Input
              id="headline"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="mt-2"
            />
          </div>
          <div>
            <Label htmlFor="slug">Slug</Label>
            <Input
              id="slug"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="mt-2"
            />
          </div>
          <div>
            <Label htmlFor="excerpt">Excerpt</Label>
            <Textarea
              id="excerpt"
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              className="mt-2"
            />
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <Label>Category</Label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-2 w-full border border-border p-2 bg-background"
              >
                <option value="">Choose category</option>
                {options.data?.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {language === "hi" ? c.name_hi : c.name_en}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <Label>Author</Label>
              <select
                value={author}
                onChange={(e) => setAuthor(e.target.value)}
                className="mt-2 w-full border border-border p-2 bg-background"
              >
                <option value="">No author</option>
                {options.data?.authors.map((a) => (
                  <option key={a.id} value={a.id}>
                    {language === "hi" ? a.name_hi : a.name_en}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <RichEditor value={content} onChange={setContent} />
          {message && <p role="status">{message}</p>}
          <div className="flex gap-3">
            <Button
              disabled={pending || !category || !title || !slug || Boolean(id)}
              onClick={() => save("draft")}
            >
              Save draft
            </Button>
            <Button
              variant="outline"
              disabled={pending || !category || !title || !slug || Boolean(id)}
              onClick={() => save("in_review")}
            >
              Submit for review
            </Button>
          </div>
        </div>
      )}
    </main>
  );
}
