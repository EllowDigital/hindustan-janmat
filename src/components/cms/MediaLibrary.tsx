import { GridSkeleton } from "@/components/loading/Loaders";
import { useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { keepPreviousData, useQuery, useQueryClient } from "@tanstack/react-query";
import { useDebouncedValue } from "./useDebouncedValue";
import {
  authorizeUpload,
  finalizeUpload,
  listMedia,
  deleteMedia,
  updateMediaMetadata,
} from "@/lib/cms/media.functions";
import type { MediaChoice } from "@/lib/cms/media";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Upload, Eye, ChevronLeft, ChevronRight, Trash2, Copy, Pencil, Check } from "lucide-react";
import { toast } from "sonner";
import { CMSPageHeader, CMSEmptyState } from "./WorkspaceUI";

type Asset = Awaited<ReturnType<typeof listMedia>>["rows"][number];
export function MediaLibrary({
  onSelect,
  imagesOnly = false,
}: {
  onSelect?: (asset: MediaChoice) => void;
  imagesOnly?: boolean;
}) {
  const authorize = useServerFn(authorizeUpload),
    finalize = useServerFn(finalizeUpload),
    list = useServerFn(listMedia),
    remove = useServerFn(deleteMedia),
    update = useServerFn(updateMediaMetadata);
  const input = useRef<HTMLInputElement>(null);
  const client = useQueryClient();
  const [page, setPage] = useState(0),
    [q, setQ] = useState(""),
    [type, setType] = useState<"all" | "image" | "video">(imagesOnly ? "image" : "all");
  const [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [selected, setSelected] = useState<Asset | null>(null),
    [editing, setEditing] = useState<Asset | null>(null);
  const search = useDebouncedValue(q);
  const assets = useQuery({
    queryKey: ["cms-media", page, search, type],
    queryFn: () => list({ data: { page, q: search, type } }),
    placeholderData: keepPreviousData,
    retry: false,
  });
  async function refresh() {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["cms-media"] }),
      client.invalidateQueries({ queryKey: ["cms-dashboard"] }),
    ]);
  }
  async function upload(file: File) {
    setPending(true);
    setError("");
    try {
      if (!file.type.startsWith("image/") && !file.type.startsWith("video/"))
        throw new Error("Choose an image or video.");
      const kind = file.type.startsWith("video/") ? "video" : "image";
      const authorization = await authorize({
        data: {
          type: kind,
          bytes: file.size,
          purpose: kind === "video" ? "articles/videos" : "articles/images",
        },
      });
      const body = new FormData();
      body.set("file", file);
      for (const [key, value] of Object.entries(authorization.params)) body.set(key, String(value));
      body.set("signature", authorization.signature);
      body.set("api_key", authorization.apiKey);
      body.set("signature_algorithm", "sha256");
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${authorization.cloud}/${kind}/upload`,
        { method: "POST", body },
      );
      if (!response.ok)
        throw new Error(
          "Upload rejected. Images must be under 10 MB; videos under 50 MB and 120 seconds.",
        );
      await finalize({ data: { requestId: authorization.requestId } });
      await refresh();
      toast.success("Media uploaded.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Upload failed.");
    } finally {
      setPending(false);
    }
  }
  async function saveMetadata() {
    if (!editing) return;
    setPending(true);
    setError("");
    try {
      await update({
        data: {
          id: editing.id,
          alt_text_hi: editing.alt_text_hi ?? "",
          alt_text_en: editing.alt_text_en ?? "",
          caption_hi: editing.caption_hi ?? "",
          caption_en: editing.caption_en ?? "",
          credit: editing.credit ?? "",
        },
      });
      setEditing(null);
      await refresh();
      toast.success("Media details saved.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Save failed.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div
      className={
        onSelect
          ? "cms-controls min-w-0 space-y-5"
          : "mx-auto w-full min-w-0 max-w-6xl space-y-5 md:py-2"
      }
    >
      {!onSelect ? (
        <CMSPageHeader
          title="Media library"
          description="Upload, organize and select the media behind your reporting."
          actions={
            <Button onClick={() => input.current?.click()} disabled={pending}>
              <Upload />
              {pending ? "Uploading…" : "Upload media"}
            </Button>
          }
        />
      ) : (
        <Button onClick={() => input.current?.click()} disabled={pending}>
          <Upload />
          {pending ? "Uploading…" : "Upload media"}
        </Button>
      )}
      <div>
        <input
          ref={input}
          type="file"
          className="hidden"
          aria-label="Upload media file"
          accept={
            imagesOnly
              ? "image/jpeg,image/png,image/webp,image/avif"
              : "image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
          }
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
            event.target.value = "";
          }}
        />
      </div>
      <div className="grid gap-3 rounded-sm border border-border bg-background p-4 sm:grid-cols-[minmax(0,1fr)_auto]">
        <Input
          className="max-w-sm"
          aria-label="Search media"
          placeholder="Search media"
          value={q}
          onChange={(event) => {
            setQ(event.target.value);
            setPage(0);
          }}
        />
        {!imagesOnly && (
          <Label className="flex items-center gap-2">
            Type
            <select
              className="border border-border bg-background p-2"
              value={type}
              onChange={(event) => {
                setType(event.target.value as typeof type);
                setPage(0);
              }}
            >
              <option value="all">All media</option>
              <option value="image">Images</option>
              <option value="video">Videos</option>
            </select>
          </Label>
        )}
      </div>
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      {assets.error ? (
        <div
          role="alert"
          className="rounded-sm border border-destructive/30 bg-background p-4 text-sm"
        >
          Media could not be loaded. Check staff access.{" "}
          <Button variant="link" onClick={() => assets.refetch()}>
            Try again
          </Button>
        </div>
      ) : assets.isPending ? (
        <GridSkeleton />
      ) : assets.data?.rows.length ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy={assets.isFetching}>
          {assets.data.rows.map((asset) => (
            <div
              key={asset.id}
              className="overflow-hidden rounded border border-border bg-background"
            >
              <div className="aspect-video bg-secondary">
                {asset.resource_type === "image" ? (
                  <img
                    src={asset.url}
                    alt={asset.alt_text_en ?? asset.alt_text_hi ?? ""}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <video
                    src={asset.url}
                    controls
                    preload="none"
                    className="h-full w-full object-contain"
                  />
                )}
              </div>
              <div className="space-y-3 p-4">
                <p className="break-all text-xs font-semibold">{asset.cloudinary_public_id}</p>
                <p className="text-xs text-muted-foreground">
                  {asset.format} · {(asset.bytes / 1048576).toFixed(2)} MB · {asset.width} ×{" "}
                  {asset.height}
                  {asset.duration ? ` · ${Number(asset.duration).toFixed(1)}s` : ""}
                </p>
                <p className="text-xs text-muted-foreground">
                  {asset.inUse ? "In use · deletion protected" : "No visible references"}
                </p>
                <div className="flex flex-wrap gap-1">
                  {onSelect && (
                    <Button
                      size="sm"
                      disabled={assets.isPlaceholderData}
                      onClick={() => onSelect(asset)}
                    >
                      <Check />
                      Select
                    </Button>
                  )}
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Preview"
                    aria-label="Preview media"
                    onClick={() => setSelected(asset)}
                  >
                    <Eye />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Copy URL"
                    aria-label="Copy media URL"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(asset.url);
                        toast.success("URL copied.");
                      } catch {
                        setError("Copy unavailable. Open the preview to copy the URL.");
                      }
                    }}
                  >
                    <Copy />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    title="Edit details"
                    aria-label="Edit media details"
                    onClick={() => setEditing(asset)}
                  >
                    <Pencil />
                  </Button>
                  {!onSelect && (
                    <Button
                      variant="ghost"
                      size="icon"
                      title="Delete"
                      aria-label="Delete media"
                      disabled={asset.inUse || pending}
                      onClick={async () => {
                        if (
                          !window.confirm(
                            "Permanently delete this asset? All article and profile references are protected.",
                          )
                        )
                          return;
                        try {
                          await remove({ data: { id: asset.id } });
                          await refresh();
                          toast.success("Media deleted.");
                        } catch (failure) {
                          setError(failure instanceof Error ? failure.message : "Deletion failed.");
                        }
                      }}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-sm border border-border bg-background">
          <CMSEmptyState
            title={q ? "No matching media" : "Your media library is ready"}
            description={
              q
                ? "Try a different search or media type."
                : "Upload images or videos to start building your publication library."
            }
            icon={Upload}
          />
        </div>
      )}
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">
          {assets.data?.count ?? 0} assets · Page {page + 1}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous page"
            disabled={!page || assets.isFetching || q !== search}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next page"
            disabled={
              assets.isFetching || q !== search || (page + 1) * 20 >= (assets.data?.count ?? 0)
            }
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>
      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle>Media preview</DialogTitle>
          </DialogHeader>
          {selected &&
            (selected.resource_type === "image" ? (
              <img
                className="max-h-[65vh] w-full object-contain"
                src={selected.url}
                alt={selected.alt_text_en ?? selected.alt_text_hi ?? ""}
              />
            ) : (
              <video
                className="max-h-[65vh] w-full"
                src={selected.url}
                controls
                preload="metadata"
              />
            ))}
          {selected?.credit && <p className="text-xs text-muted-foreground">{selected.credit}</p>}
        </DialogContent>
      </Dialog>
      <Dialog
        open={Boolean(editing)}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Media details</DialogTitle>
          </DialogHeader>
          {(["alt_text_hi", "alt_text_en", "caption_hi", "caption_en", "credit"] as const).map(
            (field) => (
              <Label key={field} className="space-y-2">
                {
                  {
                    alt_text_hi: "Alt text · Hindi",
                    alt_text_en: "Alt text · English",
                    caption_hi: "Caption · Hindi",
                    caption_en: "Caption · English",
                    credit: "Credit",
                  }[field]
                }
                <Input
                  value={editing?.[field] ?? ""}
                  onChange={(event) => {
                    if (editing) setEditing({ ...editing, [field]: event.target.value });
                  }}
                />
              </Label>
            ),
          )}
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <Button disabled={pending} onClick={saveMetadata}>
            Save details
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
