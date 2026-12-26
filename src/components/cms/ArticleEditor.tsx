import { useEffect, useRef, useState } from "react";
import type { JSONContent } from "@tiptap/react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useBlocker } from "@tanstack/react-router";
import {
  articleOptions,
  saveArticle,
  getEditorialArticle,
  createTranslation,
  editorialMedia,
} from "@/lib/cms/articles.functions";
import { MediaPicker } from "./MediaPicker";
import { getStaffAccess } from "@/lib/cms/access.functions";
import { RichEditor } from "./RichEditor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { FormSkeleton } from "@/components/loading/Loaders";

import { suggestSeo } from "@/lib/cms/seo-ai.functions";
import { Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { indianStates, upCities, UP, type LocationScope } from "@/data/locations";

import {
  articleInputSchema,
  articleValidationMessage,
  scheduledPublicationTime,
} from "@/lib/cms/article-input";

type Status = "draft" | "in_review" | "scheduled" | "published" | "archived";
export function ArticleEditor({ articleId }: { articleId?: string }) {
  const navigate = useNavigate();
  const client = useQueryClient();
  const generateSeo = useServerFn(suggestSeo);
  const [seoPending, setSeoPending] = useState(false),
    [seoError, setSeoError] = useState(""),
    [suggestions, setSuggestions] = useState<Awaited<ReturnType<typeof suggestSeo>> | null>(null);
  const translate = useServerFn(createTranslation),
    mediaFn = useServerFn(editorialMedia);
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
    refetchOnWindowFocus: false,
    refetchOnMount: false,
    retry: false,
  });
  const [language, setLanguage] = useState<"hi" | "en">("hi"),
    [title, setTitle] = useState(""),
    [subtitle, setSubtitle] = useState(""),
    [slug, setSlug] = useState(""),
    [excerpt, setExcerpt] = useState(""),
    [category, setCategory] = useState(""),
    [scope, setScope] = useState<LocationScope>("none"),
    [locState, setLocState] = useState(""),
    [locCity, setLocCity] = useState(""),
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
  const [featuredMedia, setFeaturedMedia] = useState<string | null>(null),
    [socialMedia, setSocialMedia] = useState<string | null>(null),
    [featuredUrl, setFeaturedUrl] = useState(""),
    [dirty, setDirty] = useState(false);
  useBlocker({
    shouldBlockFn: () =>
      dirty && !window.confirm("Leave this article and discard unsaved changes?"),
    enableBeforeUnload: dirty,
  });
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
    setScope((a.location_scope as LocationScope) ?? "none");
    setLocState(a.location_state ?? "");
    setLocCity(a.location_city ?? "");
    setAuthor(a.author_id ?? "");
    setSeoTitle(a.seo_title ?? "");
    setSeoDescription(a.seo_description ?? "");
    setFeatured(a.is_featured);
    setBreaking(a.is_breaking);
    setPublishedAt(a.published_at);
    setStatus(a.status);
    setFeaturedMedia(a.featured_media_id);
    setSocialMedia(a.social_media_id);
    setDirty(false);
    setSchedule("");
    setFeaturedUrl("");
    setTags(loaded.data.tags);
    const body = a.content as { blocks?: JSONContent[] };
    setContent({ type: "doc", content: body.blocks ?? [] });
    if (a.scheduled_at) {
      const date = new Date(a.scheduled_at);
      date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
      setSchedule(date.toISOString().slice(0, 16));
    }
    const mediaIds = validateImageIds(body.blocks ?? []);
    if (a.featured_media_id) mediaIds.push(a.featured_media_id);
    if (mediaIds.length)
      void mediaFn({ data: { ids: [...new Set(mediaIds)] } })
        .then((assets) => {
          setFeaturedUrl(assets.find((x) => x.id === a.featured_media_id)?.url ?? "");
          const replace = (node: JSONContent): JSONContent => ({
            ...node,
            ...(node.type === "image"
              ? {
                  attrs: {
                    ...node.attrs,
                    src:
                      assets.find((x) => x.id === node.attrs?.["mediaId"])?.url ??
                      node.attrs?.["src"],
                  },
                }
              : {}),
            ...(node.content ? { content: node.content.map(replace) } : {}),
          });
          setContent({ type: "doc", content: (body.blocks ?? []).map(replace) });
        })
        .catch(() => setMessage("Some images could not be loaded."));
  }, [loaded.data, mediaFn]);
  const saving = useRef(false);
  async function save(next: Status) {
    if (saving.current) return;
    if (
      (next === "published" || next === "archived") &&
      !window.confirm(
        next === "published" ? "Publish this language version now?" : "Archive this article?",
      )
    )
      return;
    saving.current = true;
    setPending(true);
    setMessage("");
    try {
      const parsed = articleInputSchema.safeParse({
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
        location_scope: scope,
        location_state: scope === "none" ? null : locState || null,
        location_city: scope === "city" ? locCity.trim() || null : null,
        author_id: author || null,
        featured_media_id: featuredMedia,
        social_media_id: socialMedia,
        status: next,
        is_featured: featured,
        is_breaking: breaking,
        seo_title: seoTitle || title,
        seo_description: seoDescription || excerpt,
        scheduled_at: next === "scheduled" ? scheduledPublicationTime(schedule) : null,
        published_at:
          next === "published" ? (publishedAt ?? new Date().toISOString()) : publishedAt,
        tags,
        media: [],
      });
      if (!parsed.success) {
        setMessage(articleValidationMessage(parsed.error));
        return;
      }
      const result = await saveFn({ data: parsed.data });
      const refreshed = await getFn({ data: { id: result.id } });
      setId(result.id);
      setVersion(refreshed.article.updated_at);
      setGroup(refreshed.article.translation_group_id);
      setPublishedAt(refreshed.article.published_at);
      setStatus(refreshed.article.status);
      setDirty(false);
      setMessage("Article saved.");
      client.setQueryData(["editorial-article", result.id], refreshed);
      void Promise.all([
        client.invalidateQueries({ queryKey: ["cms-records", "articles"] }),
        client.invalidateQueries({ queryKey: ["cms-dashboard"] }),
        client.invalidateQueries({ queryKey: ["cms-analytics"] }),
      ]);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Save failed.");
    } finally {
      saving.current = false;
      setPending(false);
    }
  }
  const mayPublish = access.data?.role && access.data.role !== "journalist";
  if (options.isPending || access.isPending || (articleId && loaded.isPending))
    return <FormSkeleton fields={7} />;
  if (options.error || loaded.error)
    return (
      <main className="py-6">
        <h1>Article unavailable</h1>
        <p>Check staff permissions and the article link.</p>
      </main>
    );
  return (
    <main className="mx-auto max-w-5xl w-full min-w-0 md:py-2">
      <Link to="/admin/articles" className="text-primary text-sm">
        ← Articles
      </Link>
      <div className="my-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl">{id ? "Edit article" : "Write news"}</h1>
          <p className="mt-1 text-xs text-muted-foreground" role="status">
            {pending ? "Saving…" : dirty ? "Unsaved changes" : id ? "Saved" : "New draft"}
          </p>
        </div>
        <Badge variant="secondary" className="shrink-0 capitalize">
          {status.replace("_", " ")}
        </Badge>
      </div>
      {id && (
        <Button asChild variant="outline" className="mb-5">
          <Link to="/admin/articles/$id/preview" params={{ id }}>
            Private preview
          </Link>
        </Button>
      )}
      <div className="space-y-5" onChange={() => setDirty(true)}>
        {id && (
          <section className="border-y border-border py-4">
            <h2 className="mb-3 text-lg">Language versions</h2>
            {loaded.data?.translations.map((tr) => (
              <Link
                key={tr.id}
                to="/admin/articles/$id/edit"
                params={{ id: tr.id }}
                className="mr-4 text-sm text-primary"
              >
                {tr.language === "hi" ? "हिन्दी" : "English"} · {tr.status.replace("_", " ")}
              </Link>
            ))}
            {!loaded.data?.translations.length && (
              <Button
                variant="outline"
                disabled={pending || dirty}
                onClick={async () => {
                  if (!id) return;
                  setPending(true);
                  try {
                    const result = await translate({ data: { id } });
                    await navigate({ to: "/admin/articles/$id/edit", params: { id: result.id } });
                  } catch (failure) {
                    setMessage(
                      failure instanceof Error ? failure.message : "Translation unavailable.",
                    );
                  } finally {
                    setPending(false);
                  }
                }}
              >
                Create {language === "hi" ? "English" : "Hindi"} translation draft
              </Button>
            )}
          </section>
        )}
        <Label className="grid gap-2 sm:grid-cols-[auto_160px] sm:items-center sm:justify-start">
          Article language
          <select
            className="w-full border border-border bg-background p-2"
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
        <fieldset className="grid gap-4 border border-border p-4 md:grid-cols-3">
          <legend className="px-1 text-sm font-semibold">News location</legend>
          <Label>
            Location type
            <select
              value={scope}
              onChange={(e) => {
                setScope(e.target.value as LocationScope);
                setDirty(true);
              }}
              className="mt-2 w-full border border-border bg-background p-2"
            >
              <option value="none">No specific location</option>
              <option value="state">State-level news</option>
              <option value="city">City-level news</option>
            </select>
          </Label>
          {scope !== "none" && (
            <Label>
              State
              <select
                value={locState}
                onChange={(e) => {
                  setLocState(e.target.value);
                  setLocCity("");
                  setDirty(true);
                }}
                className="mt-2 w-full border border-border bg-background p-2"
              >
                <option value="">Choose state</option>
                {indianStates.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </Label>
          )}
          {scope === "city" && (
            <Label>
              City
              {locState === UP ? (
                <select
                  value={locCity}
                  onChange={(e) => {
                    setLocCity(e.target.value);
                    setDirty(true);
                  }}
                  className="mt-2 w-full border border-border bg-background p-2"
                >
                  <option value="">Choose city</option>
                  {upCities.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              ) : (
                <Input
                  value={locCity}
                  maxLength={80}
                  placeholder="City name"
                  onChange={(e) => {
                    setLocCity(e.target.value);
                    setDirty(true);
                  }}
                  className="mt-2"
                />
              )}
            </Label>
          )}
        </fieldset>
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
        <MediaPicker
          label="Featured image"
          value={featuredMedia}
          onChange={(asset) => {
            setFeaturedMedia(asset?.id ?? null);
            setFeaturedUrl(asset?.url ?? "");
            setDirty(true);
          }}
        />
        {featuredUrl && (
          <img
            src={featuredUrl}
            alt="Selected featured image"
            className="max-h-64 w-full object-contain"
          />
        )}
        <RichEditor
          value={content}
          onChange={(value) => {
            setContent(value);
            setDirty(true);
          }}
        />
        <div className="border-t border-border pt-5">
          <h2 className="mb-4 text-xl">Search and sharing</h2>
          {mayPublish && (
            <div className="mb-5 space-y-3">
              <Button
                type="button"
                variant="outline"
                disabled={seoPending || (!title && !excerpt)}
                onClick={async () => {
                  setSeoPending(true);
                  setSeoError("");
                  setSuggestions(null);
                  function text(node: JSONContent): string {
                    return node.text ?? (node.content ?? []).map(text).join(" ");
                  }
                  try {
                    setSuggestions(
                      await generateSeo({
                        data: { title, excerpt, body: text(content).slice(0, 20000) },
                      }),
                    );
                  } catch (error) {
                    setSeoError(
                      error instanceof Error ? error.message : "Suggestions unavailable.",
                    );
                  } finally {
                    setSeoPending(false);
                  }
                }}
              >
                <Sparkles />
                {seoPending ? "Generating…" : "Generate Hindi & English SEO"}
              </Button>
              {seoError && (
                <p role="alert" className="text-sm text-destructive">
                  {seoError}
                </p>
              )}
              {suggestions && (
                <div className="grid gap-5 sm:grid-cols-2">
                  {(["hi", "en"] as const).map((l) => (
                    <section key={l} className="space-y-2 border-l border-border pl-4">
                      <h3 className="font-semibold">{l === "hi" ? "हिन्दी" : "English"}</h3>
                      <p lang={l}>{suggestions[l].title}</p>
                      <p lang={l} className="text-sm text-muted-foreground">
                        {suggestions[l].description}
                      </p>
                      <Button
                        type="button"
                        variant="outline"
                        disabled={language !== l}
                        onClick={() => {
                          setSeoTitle(suggestions[l].title);
                          setSeoDescription(suggestions[l].description);
                          setDirty(true);
                        }}
                      >
                        Apply {l === "hi" ? "Hindi" : "English"}
                      </Button>
                    </section>
                  ))}
                </div>
              )}
            </div>
          )}

          <MediaPicker
            label="Social sharing image"
            value={socialMedia}
            onChange={(asset) => {
              setSocialMedia(asset?.id ?? null);
              setDirty(true);
            }}
          />
          <p className="my-3 break-all text-sm text-muted-foreground">
            /article/{slug || "…"}?lang={language}
          </p>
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
        {message && (
          <p
            role={message === "Article saved." ? "status" : "alert"}
            className="break-words text-sm"
          >
            {message}
          </p>
        )}
        <div className="cms-savebar sticky bottom-0 z-20 grid grid-cols-2 gap-2 border-t border-border bg-background py-3 sm:flex sm:flex-wrap sm:gap-3">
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

function validateImageIds(nodes: JSONContent[]): string[] {
  return nodes.flatMap((node) => [
    ...(node.type === "image" && typeof node.attrs?.["mediaId"] === "string"
      ? [node.attrs["mediaId"]]
      : []),
    ...validateImageIds(node.content ?? []),
  ]);
}
