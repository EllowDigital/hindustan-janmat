import { useEffect, useState } from "react";
import type { JSONContent } from "@tiptap/react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { articleOptions, saveArticle, getEditorialArticle } from "@/lib/cms/articles.functions";
import { getStaffAccess } from "@/lib/cms/access.functions";
import { RichEditor } from "./RichEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type Status = "draft" | "in_review" | "scheduled" | "published" | "archived";
export function ArticleEditor({ articleId }: { articleId?: string }) {
  const optionsFn = useServerFn(articleOptions),
    saveFn = useServerFn(saveArticle),
    getFn = useServerFn(getEditorialArticle),
    accessFn = useServerFn(getStaffAccess);
  const options = useQuery({
    queryKey: ["article-options"],
    queryFn: () => optionsFn(),
    retry: false,
  });
  const access = useQuery({ queryKey: ["staff-access"], queryFn: () => accessFn(), retry: false });
  const loaded = useQuery({
    queryKey: ["editorial-article", articleId],
    queryFn: () => getFn({ data: { id: articleId ?? "" } }),
    enabled: Boolean(articleId),
    retry: false,
  });
  const [language, setLanguage] = useState<"hi" | "en">("hi"),
    [title, setTitle] = useState(""),
    [subtitle, setSubtitle] = useState(""),
    [slug, setSlug] = useState(""),
    [excerpt, setExcerpt] = useState(""),
    [category, setCategory] = useState(""),
    [author, setAuthor] = useState(""),
    [seoTitle, setSeoTitle] = useState(""),
    [seoDescription, setSeoDescription] = useState(""),
    [schedule, setSchedule] = useState(""),
    [featured, setFeatured] = useState(false),
    [breaking, setBreaking] = useState(false),
    [tags, setTags] = useState<string[]>([]),
    [content, setContent] = useState<JSONContent>({
      type: "doc",
      content: [{ type: "paragraph" }],
    }),
    [message, setMessage] = useState(""),
    [pending, setPending] = useState(false),
    [id, setId] = useState<string | null>(articleId ?? null),
    [version, setVersion] = useState<string | null>(null),
    [group, setGroup] = useState<string | null>(null),
    [publishedAt, setPublishedAt] = useState<string | null>(null),
    [status, setStatus] = useState<Status>("draft");
  useEffect(() => {
    if (!loaded.data) return;
    const a = loaded.data.article;
    setId(a.id);
    setVersion(a.updated_at);
    setGroup(a.translation_group_id);
    setLanguage(a.language === "en" ? "en" : "hi");
    setTitle(a.title);
    setSubtitle(a.subtitle ?? "");
    setSlug(a.slug);
    setExcerpt(a.excerpt ?? "");
    setCategory(a.category_id);
    setAuthor(a.author_id ?? "");
    setSeoTitle(a.seo_title ?? "");
    setSeoDescription(a.seo_description ?? "");
    setFeatured(a.is_featured);
    setBreaking(a.is_breaking);
    setPublishedAt(a.published_at);
    setStatus(a.status);
    setTags(loaded.data.tags);
    const body = a.content as { blocks?: JSONContent[] };
    setContent({ type: "doc", content: body.blocks ?? [] });
    if (a.scheduled_at) setSchedule(a.scheduled_at.slice(0, 16));
  }, [loaded.data]);
  async function save(next: Status) {
    if (
      (next === "published" || next === "archived") &&
      !window.confirm(
        next === "published" ? "Publish this language version now?" : "Archive this article?",
      )
    )
      return;
    setPending(true);
    setMessage("");
    try {
      const result = await saveFn({
        data: {
          id,
          expected_updated_at: version,
          translation_group_id: group,
          language,
          title,
          subtitle,
          slug,
          excerpt,
          content: { version: 1, blocks: (content.content ?? []) as Record<string, unknown>[] },
          category_id: category,
          author_id: author || null,
          featured_media_id: loaded.data?.article.featured_media_id ?? null,
          social_media_id: loaded.data?.article.social_media_id ?? null,
          status: next,
          is_featured: featured,
          is_breaking: breaking,
          seo_title: seoTitle || title,
          seo_description: seoDescription || excerpt,
          scheduled_at: next === "scheduled" ? new Date(schedule).toISOString() : null,
          published_at:
            next === "published" ? (publishedAt ?? new Date().toISOString()) : publishedAt,
          tags,
          media: [],
        },
      });
      const refreshed = await getFn({ data: { id: result.id } });
      setId(result.id);
      setVersion(refreshed.article.updated_at);
      setGroup(refreshed.article.translation_group_id);
      setPublishedAt(refreshed.article.published_at);
      setStatus(refreshed.article.status);
      setMessage("Article saved.");
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Save failed.");
    } finally {
      setPending(false);
    }
  }
  const mayPublish = access.data?.role && access.data.role !== "journalist";
  if (options.error || loaded.error)
    return (
      <main className="p-10">
        <h1>Article unavailable</h1>
        <p>Check staff permissions and the article link.</p>
      </main>
    );
  return (
    <main className="mx-auto max-w-5xl p-6 md:p-10">
      <Link to="/admin/articles" className="text-primary text-sm">
        ← Articles
      </Link>
      <div className="my-6 flex justify-between">
        <h1 className="text-3xl">{id ? "Edit article" : "Write news"}</h1>
        <span className="text-muted-foreground">{status.replace("_", " ")}</span>
      </div>
      {id && (
        <Button asChild variant="outline" className="mb-5">
          <Link to="/admin/articles/$id/preview" params={{ id }}>
            Private preview
          </Link>
        </Button>
      )}
      <div className="space-y-5">
        <Label className="block">
          Article language
          <select
            className="ml-4 border border-border bg-background p-2"
            value={language}
            onChange={(e) => setLanguage(e.target.value === "en" ? "en" : "hi")}
          >
            <option value="hi">हिन्दी</option>
            <option value="en">English</option>
          </select>
        </Label>
        {[
          { label: "Headline", value: title, set: setTitle },
          { label: "Subtitle", value: subtitle, set: setSubtitle },
          { label: "Slug", value: slug, set: setSlug },
        ].map((f) => (
          <div key={f.label}>
            <Label htmlFor={f.label}>{f.label}</Label>
            <Input
              id={f.label}
              value={f.value}
              onChange={(e) => f.set(e.target.value)}
              className="mt-2"
            />
          </div>
        ))}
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
          <Label>
            Category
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
          </Label>
          <Label>
            Author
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
          </Label>
        </div>
        <div className="flex flex-wrap gap-4">
          {options.data?.tags.map((tag) => (
            <Label key={tag.id} className="flex gap-2">
              <input
                type="checkbox"
                checked={tags.includes(tag.id)}
                onChange={(e) =>
                  setTags(e.target.checked ? [...tags, tag.id] : tags.filter((x) => x !== tag.id))
                }
              />
              {language === "hi" ? tag.name_hi : tag.name_en}
            </Label>
          ))}
        </div>
        <RichEditor value={content} onChange={setContent} />
        <div className="border-t border-border pt-5">
          <h2 className="mb-4 text-xl">Search and sharing</h2>
          <Label htmlFor="seo-title">SEO title</Label>
          <Input
            id="seo-title"
            className="my-2"
            value={seoTitle}
            onChange={(e) => setSeoTitle(e.target.value)}
          />
          <Label htmlFor="seo-description">Meta description</Label>
          <Textarea
            id="seo-description"
            className="mt-2"
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
          />
        </div>
        <div className="flex gap-5">
          <Label className="flex gap-2">
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
            />
            Featured
          </Label>
          <Label className="flex gap-2">
            <input
              type="checkbox"
              checked={breaking}
              onChange={(e) => setBreaking(e.target.checked)}
            />
            Breaking
          </Label>
        </div>
        {mayPublish && (
          <Label className="block">
            Publication time (local)
            <Input
              type="datetime-local"
              className="mt-2 max-w-sm"
              value={schedule}
              onChange={(e) => setSchedule(e.target.value)}
            />
          </Label>
        )}
        {message && <p role="status">{message}</p>}
        <div className="flex flex-wrap gap-3">
          <Button disabled={pending || !category || !title || !slug} onClick={() => save("draft")}>
            Save draft
          </Button>
          <Button
            variant="outline"
            disabled={pending || !category || !title || !slug}
            onClick={() => save("in_review")}
          >
            Submit for review
          </Button>
          {mayPublish && (
            <>
              <Button
                disabled={pending || !category || !title || !slug}
                onClick={() => save("published")}
              >
                {status === "published" ? "Update published article" : "Publish now"}
              </Button>
              <Button
                variant="outline"
                disabled={pending || !schedule || !category}
                onClick={() => save("scheduled")}
              >
                Schedule
              </Button>
              {id && (
                <Button variant="outline" disabled={pending} onClick={() => save("archived")}>
                  Archive
                </Button>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}
