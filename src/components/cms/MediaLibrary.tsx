import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import {
  authorizeUpload,
  finalizeUpload,
  mediaPreview,
  deleteMedia,
} from "@/lib/cms/media.functions";
import { listRecords } from "@/lib/cms/records.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Upload, Eye, ChevronLeft, ChevronRight, Trash2 } from "lucide-react";
export function MediaLibrary() {
  const authorize = useServerFn(authorizeUpload);
  const finalize = useServerFn(finalizeUpload);
  const preview = useServerFn(mediaPreview);
  const remove = useServerFn(deleteMedia);
  const list = useServerFn(listRecords);
  const [page, setPage] = useState(0);
  const [q, setQ] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [url, setUrl] = useState("");
  const assets = useQuery({
    queryKey: ["cms-media", page, q],
    queryFn: () => list({ data: { table: "media_assets", page, q } }),
    retry: false,
  });
  async function upload(file: File) {
    setPending(true);
    setError("");
    try {
      const type = file.type.startsWith("video/") ? "video" : "image";
      const authorization = await authorize({
        data: {
          type,
          bytes: file.size,
          purpose: type === "video" ? "articles/videos" : "articles/images",
        },
      });
      const body = new FormData();
      body.set("file", file);
      for (const [key, value] of Object.entries(authorization.params)) body.set(key, String(value));
      body.set("signature", authorization.signature);
      body.set("api_key", authorization.apiKey);
      body.set("signature_algorithm", "sha256");
      const response = await fetch(
        `https://api.cloudinary.com/v1_1/${authorization.cloud}/${type}/upload`,
        { method: "POST", body },
      );
      if (!response.ok)
        throw new Error(
          "Cloudinary rejected this upload. Check format and account upload settings.",
        );
      await finalize({ data: { requestId: authorization.requestId } });
      await assets.refetch();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setPending(false);
    }
  }
  return (
    <main className="mx-auto max-w-6xl p-6 md:p-9">
      <Link to="/admin" className="text-primary text-sm">
        ← Newsroom
      </Link>
      <div className="my-6 flex flex-wrap justify-between gap-4">
        <h1 className="text-3xl">Media library</h1>
        <label className="flex items-center gap-2 cursor-pointer text-primary">
          <Upload className="size-4" />
          {pending ? "Uploading…" : "Upload media"}
          <input
            className="hidden"
            type="file"
            accept="image/jpeg,image/png,image/webp,image/avif,video/mp4,video/webm,video/quicktime"
            disabled={pending}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
              e.target.value = "";
            }}
          />
        </label>
      </div>
      <Input
        className="max-w-sm mb-5"
        placeholder="Search media"
        aria-label="Search media"
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setPage(0);
        }}
      />
      {error && (
        <p role="alert" className="text-destructive mb-5">
          {error}
        </p>
      )}
      {assets.error ? (
        <p role="alert">Active staff access is required to view media.</p>
      ) : assets.isPending ? (
        <p>Loading media…</p>
      ) : assets.data?.rows.length ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {assets.data.rows.map((raw) => {
            const asset = raw as unknown as {
              id: string;
              cloudinary_public_id: string;
              resource_type: string;
              bytes: number;
              width: number;
              height: number;
              duration: number | null;
            };
            return (
              <div className="border border-border bg-background rounded p-5" key={asset.id}>
                <p className="break-all font-semibold text-sm">{asset.cloudinary_public_id}</p>
                <p className="my-3 text-xs text-muted-foreground">
                  {asset.resource_type} · {(asset.bytes / 1048576).toFixed(2)} MB · {asset.width} ×{" "}
                  {asset.height}
                  {asset.duration ? ` · ${asset.duration}s` : ""}
                </p>
                <Button
                  variant="outline"
                  onClick={async () => {
                    try {
                      const result = await preview({ data: { id: asset.id } });
                      setUrl(result.url);
                    } catch (e) {
                      setError(e instanceof Error ? e.message : "Preview unavailable.");
                    }
                  }}
                >
                  <Eye />
                  Preview
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label="Delete media"
                  onClick={async () => {
                    if (
                      !window.confirm(
                        "Permanently delete this Cloudinary asset? Referenced media cannot be deleted.",
                      )
                    )
                      return;
                    try {
                      await remove({ data: { id: asset.id } });
                      await assets.refetch();
                      setUrl("");
                    } catch (e) {
                      setError(e instanceof Error ? e.message : "Deletion failed.");
                    }
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="border-y border-border py-16 text-center text-muted-foreground">
          No media uploaded yet.
        </div>
      )}
      {url && (
        <div className="mt-6">
          <a href={url} target="_blank" rel="noreferrer" className="text-primary underline">
            Open secure media preview
          </a>
        </div>
      )}
      <div className="mt-6 flex justify-end gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous page"
          disabled={!page}
          onClick={() => setPage(page - 1)}
        >
          <ChevronLeft />
        </Button>
        <Button
          variant="outline"
          size="icon"
          aria-label="Next page"
          disabled={(page + 1) * 20 >= (assets.data?.count ?? 0)}
          onClick={() => setPage(page + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
    </main>
  );
}
