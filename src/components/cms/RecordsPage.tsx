import { TableSkeleton } from "@/components/loading/Loaders";
import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebouncedValue } from "./useDebouncedValue";
import {
  listRecords,
  saveRecord,
  deleteRecord,
  updateContact,
  type RecordTable,
} from "@/lib/cms/records.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  Pencil,
  Trash2,
  Plus,
  ChevronLeft,
  ChevronRight,
  Search,
  Loader2,
  RefreshCw,
} from "lucide-react";

type Editable = "categories" | "tags" | "authors" | "breaking_news";
const fields: Record<Editable, string[]> = {
  categories: ["name_hi", "name_en", "slug", "description_hi", "description_en", "display_order"],
  tags: ["name_hi", "name_en", "slug"],
  authors: ["name_hi", "name_en", "slug", "bio_hi", "bio_en", "designation"],
  breaking_news: ["text_hi", "text_en", "link", "display_order", "starts_at", "expires_at"],
};
export function RecordsPage({ table, title }: { table: RecordTable; title: string }) {
  const list = useServerFn(listRecords);
  const save = useServerFn(saveRecord);
  const remove = useServerFn(deleteRecord);
  const update = useServerFn(updateContact);
  const [q, setQ] = useState("");
  const client = useQueryClient();
  const search = useDebouncedValue(q);
  const [page, setPage] = useState(0);
  const [record, setRecord] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const rows = useQuery({
    queryKey: ["cms-records", table, page, search],
    queryFn: () => list({ data: { table, page, q: search } }),
    placeholderData: (previous, query) => (query?.queryKey[1] === table ? previous : undefined),
    retry: false,
  });
  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["cms-records", table] }),
      client.invalidateQueries({ queryKey: ["cms-dashboard"] }),
      client.invalidateQueries({ queryKey: ["article-options"] }),
    ]);
  }
  const editable =
    table === "categories" || table === "tags" || table === "authors" || table === "breaking_news"
      ? table
      : null;
  async function persist() {
    if (!editable || !record) return;
    setPending(true);
    setError("");
    try {
      const payload = { ...record };
      if (editable === "categories" || editable === "breaking_news")
        payload["display_order"] = Number(payload["display_order"] ?? 0);
      if (editable === "breaking_news") {
        payload["starts_at"] = new Date(String(payload["starts_at"])).toISOString();
        payload["expires_at"] = payload["expires_at"]
          ? new Date(String(payload["expires_at"])).toISOString()
          : null;
        payload["link"] = payload["link"] || null;
      }
      await save({ data: { table: editable, record: payload } });
      setRecord(null);
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save.");
    } finally {
      setPending(false);
    }
  }
  async function destroy(id: string) {
    if (
      !["articles", "categories", "tags", "authors", "breaking_news", "contact_messages"].includes(
        table,
      ) ||
      !window.confirm("Delete this record? This cannot be undone.")
    )
      return;
    try {
      await remove({
        data: {
          table: table as
            "articles" | "categories" | "tags" | "authors" | "breaking_news" | "contact_messages",
          id,
        },
      });
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete.");
    }
  }
  return (
    <main className="mx-auto max-w-6xl w-full min-w-0 md:py-2">
      <Link to="/admin" className="text-primary text-sm">
        ← Newsroom
      </Link>
      <div className="my-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="min-w-0 break-words text-2xl sm:text-3xl">{title}</h1>
        {editable && (
          <Button
            onClick={() =>
              setRecord({ is_active: true, display_order: 0, starts_at: new Date().toISOString() })
            }
          >
            <Plus />
            Add {title.toLowerCase()}
          </Button>
        )}
        {table === "articles" && (
          <Button asChild>
            <Link to="/admin/articles/new">
              <Plus />
              Write news
            </Link>
          </Button>
        )}
      </div>
      <div className="mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-y border-border py-3">
        <div className="relative min-w-0 sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-3 size-4 text-muted-foreground" />
          <Input
            aria-label={`Search ${title}`}
            placeholder="Search"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(0);
            }}
            className="w-full pl-9"
          />
        </div>
        <Button
          variant="ghost"
          size="icon"
          title="Refresh records"
          aria-label="Refresh records"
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
      {error && (
        <p role="alert" className="mb-4 text-destructive">
          {error}
        </p>
      )}
      {rows.isPending ? (
        <TableSkeleton />
      ) : rows.error ? (
        <div role="alert" className="py-10">
          <p>
            Records could not be loaded. An active staff account with appropriate permissions is
            required.
          </p>
          <Button variant="outline" className="mt-4" onClick={() => rows.refetch()}>
            <RefreshCw /> Try again
          </Button>
        </div>
      ) : rows.data?.rows.length ? (
        <div className="overflow-x-auto" aria-busy={rows.isFetching}>
          <table className="w-full text-left text-sm max-md:block">
            <thead className="max-md:hidden">
              <tr className="border-b border-border">
                <th className="py-3">Record</th>
                <th>Status / details</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="max-md:block">
              {rows.data.rows.map((raw) => {
                const row = raw as unknown as Record<string, unknown>;
                const id = String(row["id"]);
                return (
                  <tr
                    key={id}
                    className="border-b border-border hover:bg-accent/40 max-md:grid max-md:grid-cols-[minmax(0,1fr)_auto] max-md:gap-x-3 max-md:py-3"
                  >
                    <td className="max-w-lg py-4 max-md:col-span-2 max-md:py-0 [overflow-wrap:anywhere]">
                      <p className="font-semibold">
                        {String(
                          row["title"] ??
                            row["name_hi"] ??
                            row["text_hi"] ??
                            row["subject"] ??
                            row["full_name"] ??
                            row["cloudinary_public_id"] ??
                            row["setting_key"] ??
                            row["action"] ??
                            row["view_date"] ??
                            id,
                        )}
                      </p>
                      {table === "contact_messages" && (
                        <details className="mt-2">
                          <summary className="cursor-pointer text-primary">Read message</summary>
                          <p className="mt-2">
                            {String(row["name"])} · {String(row["email"])}
                          </p>
                          <p className="mt-2 whitespace-pre-wrap">{String(row["message"])}</p>
                        </details>
                      )}
                    </td>
                    <td className="max-md:self-center max-md:pt-2 max-md:text-xs max-md:text-muted-foreground">
                      {String(
                        row["status"] ??
                          row["language"] ??
                          (row["is_active"] === false
                            ? "Inactive"
                            : (row["view_count"] ?? row["resource_type"] ?? "Active")),
                      )}
                    </td>
                    <td>
                      <div className="flex flex-wrap justify-end gap-2 max-md:pt-2">
                        {table === "articles" && (
                          <Button variant="ghost" size="icon" asChild>
                            <Link
                              to="/admin/articles/$id/edit"
                              params={{ id }}
                              aria-label="Edit article"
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
                            onClick={() => setRecord(row)}
                          >
                            <Pencil />
                          </Button>
                        )}
                        {table === "contact_messages" && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                await update({ data: { id, status: "read" } });
                                await refresh();
                              }}
                            >
                              Read
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={async () => {
                                await update({ data: { id, status: "resolved" } });
                                await refresh();
                              }}
                            >
                              Resolve
                            </Button>
                          </>
                        )}
                        {[
                          "articles",
                          "categories",
                          "tags",
                          "authors",
                          "breaking_news",
                          "contact_messages",
                        ].includes(table) && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label="Delete record"
                            onClick={() => destroy(id)}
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
        <div className="border-y border-border py-16 text-center text-muted-foreground">
          No {title.toLowerCase()} found.
        </div>
      )}
      <div className="mt-5 flex items-center justify-between">
        <span className="text-sm text-muted-foreground">
          {rows.data?.count ?? 0} records · Page {page + 1}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous page"
            disabled={page === 0 || rows.isFetching || q !== search}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next page"
            disabled={rows.isFetching || q !== search || (page + 1) * 20 >= (rows.data?.count ?? 0)}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <Dialog
        open={Boolean(record && editable)}
        onOpenChange={(open) => {
          if (!open) setRecord(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
          </DialogHeader>
          {editable &&
            fields[editable].map((field) => (
              <div key={field} className="space-y-1">
                <Label htmlFor={field}>{field.replaceAll("_", " ")}</Label>
                <Input
                  id={field}
                  value={String(record?.[field] ?? "")}
                  onChange={(e) => setRecord({ ...record, [field]: e.target.value })}
                />
              </div>
            ))}
          {editable !== "tags" && (
            <Label className="flex gap-3">
              <input
                type="checkbox"
                checked={record?.["is_active"] !== false}
                onChange={(e) => setRecord({ ...record, is_active: e.target.checked })}
              />
              Active
            </Label>
          )}
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <Button disabled={pending} onClick={persist}>
            Save
          </Button>
        </DialogContent>
      </Dialog>
    </main>
  );
}
