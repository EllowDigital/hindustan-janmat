import { TableSkeleton } from "@/components/loading/Loaders";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebouncedValue } from "./useDebouncedValue";
import {
  listRecords,
  saveRecord,
  deleteRecord,
  updateContact,
  type RecordTable,
} from "@/lib/cms/records.functions";
import {
  articleStatuses,
  articleStatusLabels,
  recordLabel,
  localDateTime,
  type ArticleListFilters,
} from "@/lib/cms/listing";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Pencil,
  Trash2,
  Plus,
  ChevronLeft,
  ChevronRight,
  Search,
  Loader2,
  RefreshCw,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { ArticleStatusBadge, CMSEmptyState, CMSPageHeader } from "./WorkspaceUI";

type Editable = "categories" | "tags" | "authors" | "breaking_news";
type Deletable = "articles" | Editable | "contact_messages";
const fields: Record<Editable, string[]> = {
  categories: ["name_hi", "name_en", "slug", "description_hi", "description_en", "display_order"],
  tags: ["name_hi", "name_en", "slug"],
  authors: ["name_hi", "name_en", "slug", "bio_hi", "bio_en", "designation"],
  breaking_news: ["text_hi", "text_en", "link", "display_order", "starts_at", "expires_at"],
};
const fieldLabels: Record<string, string> = {
  name_hi: "Name · Hindi",
  name_en: "Name · English",
  slug: "URL slug",
  description_hi: "Description · Hindi",
  description_en: "Description · English",
  bio_hi: "Biography · Hindi",
  bio_en: "Biography · English",
  display_order: "Display order",
  designation: "Designation",
  text_hi: "Ticker text · Hindi",
  text_en: "Ticker text · English",
  link: "Link (website path or HTTPS)",
  starts_at: "Starts at · local time",
  expires_at: "Expires at · local time (optional)",
};
const descriptions: Partial<Record<RecordTable, string>> = {
  articles:
    "Find a story, check its progress and continue editing. Each language publishes independently.",
  categories: "Organize your real publication sections and control their display order.",
  tags: "Keep related stories discoverable with consistent topic labels.",
  authors: "Manage the people and bylines behind your reporting.",
  breaking_news: "Manage timely alerts and their start and expiry times.",
  contact_messages: "Read reader messages, mark them read and resolve conversations.",
};
export function RecordsPage({
  table,
  title,
  articleFilters,
  onArticleFiltersChange,
}: {
  table: RecordTable;
  title: string;
  articleFilters?: ArticleListFilters;
  onArticleFiltersChange?: (next: Partial<ArticleListFilters>) => void;
}) {
  const list = useServerFn(listRecords),
    save = useServerFn(saveRecord),
    remove = useServerFn(deleteRecord),
    update = useServerFn(updateContact);
  const [localQ, setQ] = useState(""),
    [localPage, setPage] = useState(0);
  const q = articleFilters?.q ?? localQ;
  const page = articleFilters ? articleFilters.page - 1 : localPage;
  const status = articleStatuses.find((s) => s === articleFilters?.status) ?? "";
  const language =
    articleFilters?.language === "hi" ? "hi" : articleFilters?.language === "en" ? "en" : "";
  const search = useDebouncedValue(q);
  const client = useQueryClient();
  const [record, setRecord] = useState<Record<string, unknown> | null>(null);
  const [deleting, setDeleting] = useState<{ id: string; label: string } | null>(null);
  const [error, setError] = useState("");
  const rows = useQuery({
    queryKey: ["cms-records", table, page, search, status, language],
    queryFn: () =>
      list({
        data: { table, page, q: search, ...(table === "articles" ? { status, language } : {}) },
      }),
    placeholderData: (previous, query) => (query?.queryKey[1] === table ? previous : undefined),
    retry: false,
  });
  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["cms-records", table] }),
      client.invalidateQueries({ queryKey: ["cms-dashboard"] }),
      client.invalidateQueries({ queryKey: ["article-options"] }),
      client.invalidateQueries({ queryKey: ["published-news"] }),
      client.invalidateQueries({ queryKey: ["published-list"] }),
    ]);
  }
  const saveMutation = useMutation({
    mutationFn: (input: Parameters<typeof save>[0]) => save(input),
    onSuccess: async () => {
      setRecord(null);
      await refresh();
      toast.success("Record saved.");
    },
  });
  const deleteMutation = useMutation({
    mutationFn: (input: Parameters<typeof remove>[0]) => remove(input),
    onSuccess: async () => {
      setDeleting(null);
      await refresh();
      toast.success("Record deleted.");
    },
  });
  const contactMutation = useMutation({
    mutationFn: (input: Parameters<typeof update>[0]) => update(input),
    onSuccess: async () => {
      await refresh();
      toast.success("Message updated.");
    },
    onError: (e) =>
      setError(e instanceof Error ? e.message : "Message could not be updated. Please try again."),
  });
  const busy = saveMutation.isPending || deleteMutation.isPending || contactMutation.isPending;
  const editable =
    table === "categories" || table === "tags" || table === "authors" || table === "breaking_news"
      ? table
      : null;
  const canDelete = [
    "articles",
    "categories",
    "tags",
    "authors",
    "breaking_news",
    "contact_messages",
  ].includes(table);
  function openRecord(value: Record<string, unknown>) {
    setError("");
    saveMutation.reset();
    setRecord(value);
  }
  async function persist() {
    if (!editable || !record || saveMutation.isPending) return;
    setError("");
    try {
      const payload = { ...record };
      if (editable === "categories" || editable === "breaking_news")
        payload["display_order"] = Number(payload["display_order"] ?? 0);
      if (editable === "breaking_news") {
        const start = new Date(String(payload["starts_at"]));
        const end = payload["expires_at"] ? new Date(String(payload["expires_at"])) : null;
        if (Number.isNaN(start.getTime()) || (end && Number.isNaN(end.getTime())))
          throw new Error("Choose valid start and expiry times.");
        payload["starts_at"] = start.toISOString();
        payload["expires_at"] = end?.toISOString() ?? null;
        payload["link"] = payload["link"] || null;
      }
      await saveMutation.mutateAsync({ data: { table: editable, record: payload } });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save. Please try again.");
    }
  }
  function changePage(next: number) {
    if (onArticleFiltersChange) onArticleFiltersChange({ page: next + 1 });
    else setPage(next);
  }
  function changeSearch(value: string) {
    if (onArticleFiltersChange) onArticleFiltersChange({ q: value, page: 1 });
    else {
      setQ(value);
      setPage(0);
    }
  }
  const filtered = Boolean(q || status || language);
  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl md:py-2">
      <CMSPageHeader
        title={title}
        description={descriptions[table] ?? "Manage your publication records."}
        actions={
          editable ? (
            <Button
              onClick={() =>
                openRecord({
                  is_active: true,
                  display_order: 0,
                  starts_at: new Date().toISOString(),
                })
              }
            >
              <Plus /> Add {title.toLowerCase()}
            </Button>
          ) : table === "articles" ? (
            <Button asChild>
              <Link to="/admin/articles/new">
                <Plus /> Write news
              </Link>
            </Button>
          ) : undefined
        }
      />
      <section
        className="overflow-hidden rounded-sm border border-border bg-background"
        aria-label={`${title} list`}
      >
        <div className="grid gap-3 border-b border-border p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
          <div className="relative min-w-0 sm:max-w-md">
            <Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" />
            <Input
              aria-label={`Search ${title}`}
              placeholder={`Search ${title.toLowerCase()}…`}
              value={q}
              onChange={(e) => changeSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {articleFilters && onArticleFiltersChange && (
              <>
                <select
                  aria-label="Article status"
                  className="min-w-0 flex-1 rounded-sm border border-input bg-background px-3 py-2 text-sm sm:flex-none"
                  value={status}
                  onChange={(e) => onArticleFiltersChange({ status: e.target.value, page: 1 })}
                >
                  <option value="">All statuses</option>
                  {articleStatuses.map((s) => (
                    <option key={s} value={s}>
                      {articleStatusLabels[s]}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Article language"
                  className="min-w-0 flex-1 rounded-sm border border-input bg-background px-3 py-2 text-sm sm:flex-none"
                  value={language}
                  onChange={(e) => onArticleFiltersChange({ language: e.target.value, page: 1 })}
                >
                  <option value="">Both languages</option>
                  <option value="hi">Hindi</option>
                  <option value="en">English</option>
                </select>
              </>
            )}
            <Button
              variant="outline"
              size="icon"
              aria-label="Refresh records"
              title="Refresh records"
              disabled={rows.isFetching}
              onClick={() => rows.refetch()}
            >
              {rows.isFetching ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" />
              ) : (
                <RefreshCw />
              )}
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 text-xs text-muted-foreground">
          <span role="status">
            {rows.isPending
              ? "Loading records…"
              : rows.isFetching || q !== search
                ? "Updating results…"
                : `${rows.data?.count ?? 0} ${filtered ? "matching" : "total"} records`}
          </span>
          {filtered && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                changeSearch("");
                onArticleFiltersChange?.({ q: "", status: "", language: "", page: 1 });
              }}
            >
              Clear filters
            </Button>
          )}
        </div>
        {error && !record && (
          <p role="alert" className="border-b border-destructive/20 p-4 text-sm text-destructive">
            {error}
          </p>
        )}
        {rows.error && (
          <div role="alert" className="border-b border-destructive/20 p-4 text-sm text-destructive">
            Records could not be refreshed.{" "}
            {rows.data
              ? "The last loaded results remain visible."
              : "Check your staff access and try again."}
            <Button variant="link" onClick={() => rows.refetch()}>
              Try again
            </Button>
          </div>
        )}
        {rows.isPending ? (
          <div className="px-4">
            <TableSkeleton />
          </div>
        ) : rows.data?.rows.length ? (
          <div className="overflow-x-auto px-4" aria-busy={rows.isFetching}>
            <table className="w-full text-left text-sm max-md:block">
              <thead className="max-md:hidden">
                <tr className="border-b border-border text-xs text-muted-foreground">
                  <th className="py-3 font-medium">{table === "articles" ? "Story" : "Record"}</th>
                  <th className="font-medium">Status / details</th>
                  <th className="text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="max-md:block">
                {rows.data.rows.map((raw) => {
                  const row = raw as unknown as Record<string, unknown>,
                    id = String(row["id"]),
                    label = recordLabel(row);
                  return (
                    <tr
                      key={id}
                      className="border-b border-border last:border-b-0 hover:bg-secondary/50 max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:py-4"
                    >
                      <td className="min-w-0 max-w-lg py-4 pr-4 [overflow-wrap:anywhere] max-md:col-span-2 max-md:py-0">
                        {table === "articles" ? (
                          <Link
                            to="/admin/articles/$id/edit"
                            params={{ id }}
                            className="line-clamp-2 font-semibold hover:text-primary"
                          >
                            {label}
                          </Link>
                        ) : (
                          <p className="font-semibold">{label}</p>
                        )}
                        {table === "articles" && (
                          <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                            <Badge variant="outline" className="text-[10px]">
                              {String(row["language"] ?? "").toUpperCase()}
                            </Badge>
                            {Boolean(row["updated_at"]) && (
                              <span>
                                Updated{" "}
                                {new Date(String(row["updated_at"])).toLocaleDateString("en-IN", {
                                  day: "numeric",
                                  month: "short",
                                  year: "numeric",
                                })}
                              </span>
                            )}
                          </div>
                        )}
                        {Boolean(row["slug"]) && table !== "articles" && (
                          <p className="mt-1 text-xs text-muted-foreground">
                            /{String(row["slug"])}
                          </p>
                        )}
                        {table === "contact_messages" && (
                          <details className="mt-2">
                            <summary className="cursor-pointer text-xs font-medium text-primary">
                              Read message
                            </summary>
                            <p className="mt-3 text-xs">
                              {String(row["name"])} · {String(row["email"])}
                            </p>
                            <p className="mt-2 whitespace-pre-wrap text-sm">
                              {String(row["message"])}
                            </p>
                          </details>
                        )}
                      </td>
                      <td className="max-md:self-center max-md:pt-3">
                        {table === "articles" ? (
                          <ArticleStatusBadge status={String(row["status"])} />
                        ) : (
                          <Badge variant="outline" className="text-xs capitalize">
                            {String(
                              row["status"] ??
                                (row["is_active"] === false
                                  ? "Inactive"
                                  : (row["view_count"] ?? row["resource_type"] ?? "Active")),
                            )}
                          </Badge>
                        )}
                      </td>
                      <td>
                        <div className="flex flex-wrap justify-end gap-1 max-md:pt-2">
                          {table === "articles" && (
                            <Button variant="ghost" size="icon" asChild>
                              <Link
                                to="/admin/articles/$id/edit"
                                params={{ id }}
                                aria-label="Edit article"
                                title="Edit article"
                              >
                                <Pencil />
                              </Link>
                            </Button>
                          )}
                          {editable && (
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label="Edit record"
                              title="Edit record"
                              disabled={busy}
                              onClick={() => openRecord(row)}
                            >
                              <Pencil />
                            </Button>
                          )}
                          {table === "contact_messages" && (
                            <>
                              {["read", "resolved"].map((next) => (
                                <Button
                                  key={next}
                                  variant="outline"
                                  size="sm"
                                  disabled={busy || row["status"] === next}
                                  onClick={() => {
                                    setError("");
                                    contactMutation.mutate({
                                      data: { id, status: next as "read" | "resolved" },
                                    });
                                  }}
                                >
                                  {contactMutation.isPending &&
                                  contactMutation.variables?.data.id === id ? (
                                    <Loader2 className="size-3 animate-spin motion-reduce:animate-none" />
                                  ) : null}
                                  {next === "read" ? "Mark read" : "Resolve"}
                                </Button>
                              ))}
                            </>
                          )}
                          {canDelete && (
                            <Button
                              variant="ghost"
                              size="icon"
                              className="text-muted-foreground hover:text-destructive"
                              aria-label="Delete record"
                              title="Delete record"
                              disabled={busy || rows.isPlaceholderData}
                              onClick={() => {
                                deleteMutation.reset();
                                setDeleting({ id, label });
                              }}
                            >
                              <Trash2 />
                            </Button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          !rows.error && (
            <CMSEmptyState
              title={filtered ? "No matching records" : `No ${title.toLowerCase()} yet`}
              description={
                filtered
                  ? "Try a different search or clear the filters to see all records."
                  : "Your saved publication records will appear here."
              }
              {...(table === "articles" ? { icon: FileText } : {})}
            />
          )
        )}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3">
          <span className="text-xs text-muted-foreground">
            Page {page + 1} of {Math.max(1, Math.ceil((rows.data?.count ?? 0) / 20))} · 20 per page
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="icon"
              aria-label="Previous page"
              disabled={page === 0 || rows.isFetching || q !== search}
              onClick={() => changePage(page - 1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              variant="outline"
              size="icon"
              aria-label="Next page"
              disabled={
                rows.isFetching || q !== search || (page + 1) * 20 >= (rows.data?.count ?? 0)
              }
              onClick={() => changePage(page + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      </section>
      <Dialog
        open={Boolean(record && editable)}
        onOpenChange={(open) => {
          if (!open && !saveMutation.isPending) setRecord(null);
        }}
      >
        <DialogContent className="cms-controls max-h-[90dvh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {record?.["id"] ? "Edit" : "Add"} {title.toLowerCase()}
            </DialogTitle>
            <DialogDescription>
              Keep Hindi and English labels clear and consistent for readers.
            </DialogDescription>
          </DialogHeader>
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              void persist();
            }}
          >
            <fieldset disabled={saveMutation.isPending} className="space-y-4">
              {editable &&
                fields[editable].map((field) => (
                  <div key={field} className="space-y-1.5">
                    <Label htmlFor={field}>{fieldLabels[field] ?? field}</Label>
                    {/description|bio|text_/.test(field) ? (
                      <Textarea
                        id={field}
                        rows={3}
                        value={String(record?.[field] ?? "")}
                        onChange={(e) => setRecord({ ...record, [field]: e.target.value })}
                      />
                    ) : (
                      <Input
                        id={field}
                        type={
                          field === "display_order"
                            ? "number"
                            : field.endsWith("_at")
                              ? "datetime-local"
                              : "text"
                        }
                        required={["name_hi", "name_en", "slug", "starts_at"].includes(field)}
                        value={
                          field.endsWith("_at")
                            ? localDateTime(record?.[field])
                            : String(record?.[field] ?? "")
                        }
                        onChange={(e) =>
                          setRecord({
                            ...record,
                            [field]:
                              field.endsWith("_at") && e.target.value
                                ? new Date(e.target.value).toISOString()
                                : e.target.value,
                          })
                        }
                      />
                    )}
                  </div>
                ))}
              {editable !== "tags" && (
                <Label className="flex items-center gap-3">
                  <input
                    type="checkbox"
                    className="size-4 accent-primary"
                    checked={record?.["is_active"] !== false}
                    onChange={(e) => setRecord({ ...record, is_active: e.target.checked })}
                  />{" "}
                  Active and available
                </Label>
              )}
            </fieldset>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                disabled={saveMutation.isPending}
                onClick={() => setRecord(null)}
              >
                Cancel
              </Button>
              <Button disabled={saveMutation.isPending}>
                {saveMutation.isPending && (
                  <Loader2 className="animate-spin motion-reduce:animate-none" />
                )}
                {saveMutation.isPending ? "Saving…" : "Save record"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(deleting)}
        onOpenChange={(open) => {
          if (!open && !deleteMutation.isPending) setDeleting(null);
        }}
      >
        <DialogContent className="cms-controls">
          <DialogHeader>
            <DialogTitle>Permanently delete this record?</DialogTitle>
            <DialogDescription>
              This cannot be undone. Linked records may prevent deletion.
            </DialogDescription>
          </DialogHeader>
          <p className="break-words border-l-2 border-destructive pl-3 text-sm font-semibold">
            {deleting?.label}
          </p>
          {deleteMutation.error && (
            <p role="alert" className="text-sm text-destructive">
              {deleteMutation.error instanceof Error
                ? deleteMutation.error.message
                : "Deletion failed. Please try again."}
            </p>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              disabled={deleteMutation.isPending}
              onClick={() => setDeleting(null)}
            >
              Cancel
            </Button>
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() => {
                if (deleting && canDelete)
                  deleteMutation.mutate({ data: { table: table as Deletable, id: deleting.id } });
              }}
            >
              {deleteMutation.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" />
              ) : (
                <Trash2 />
              )}
              {deleteMutation.isPending ? "Deleting…" : "Delete permanently"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
