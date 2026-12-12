import { FormSkeleton } from "@/components/loading/Loaders";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { getSettings, saveSettings } from "@/lib/cms/settings.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MediaPicker } from "./MediaPicker";
import { LogMaintenance } from "./LogMaintenance";
type Settings = Awaited<ReturnType<typeof getSettings>>;
export function SettingsPage() {
  const client = useQueryClient();
  const [pending, setPending] = useState(false);
  const get = useServerFn(getSettings),
    save = useServerFn(saveSettings);
  const query = useQuery({
    queryKey: ["publication-settings"],
    queryFn: () => get(),
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnMount: false,
  });
  const [value, setValue] = useState<Settings | null>(null),
    [message, setMessage] = useState("");
  useEffect(() => {
    if (query.data) setValue(query.data);
  }, [query.data]);
  return (
    <main className="max-w-3xl mx-auto w-full min-w-0 md:py-2">
      <Link to="/admin" className="text-primary">
        ← Newsroom
      </Link>
      <h1 className="my-6 text-2xl sm:text-3xl">Website settings</h1>
      {query.error ? (
        <p role="alert">Administrator permission required.</p>
      ) : !value ? (
        <FormSkeleton fields={6} />
      ) : (
        <form
          className="space-y-5"
          onSubmit={async (e) => {
            e.preventDefault();
            setPending(true);
            try {
              await save({ data: value });
              client.setQueryData(["publication-settings"], value);
              setMessage("Settings saved.");
            } catch (e) {
              setMessage(e instanceof Error ? e.message : "Save failed.");
            } finally {
              setPending(false);
            }
          }}
        >
          {(
            [
              "name_hi",
              "name_en",
              "tagline",
              "contact_email",
              "contact_phone",
              "address",
              "seo_description",
              "footer",
            ] as const
          ).map((key) => (
            <div key={key}>
              <Label htmlFor={key}>{key.replaceAll("_", " ")}</Label>
              <Input
                id={key}
                className="mt-2"
                value={value[key]}
                onChange={(e) => setValue({ ...value, [key]: e.target.value })}
              />
            </div>
          ))}
          <Label className="grid gap-2 sm:grid-cols-[auto_160px] sm:items-center sm:justify-start">
            Default language
            <select
              className="w-full border border-border bg-background p-2"
              value={value.default_language}
              onChange={(e) =>
                setValue({ ...value, default_language: e.target.value === "en" ? "en" : "hi" })
              }
            >
              <option value="hi">Hindi</option>
              <option value="en">English</option>
            </select>
          </Label>
          <div className="grid gap-6 sm:grid-cols-2">
            <MediaPicker
              label="Publication logo"
              value={value.logo_media_id}
              onChange={(asset) => setValue({ ...value, logo_media_id: asset?.id ?? null })}
            />
            <MediaPicker
              label="Favicon"
              value={value.favicon_media_id}
              onChange={(asset) => setValue({ ...value, favicon_media_id: asset?.id ?? null })}
            />
          </div>
          {["facebook", "instagram", "youtube", "x"].map((key) => (
            <div key={key}>
              <Label htmlFor={`social-${key}`}>{key} URL</Label>
              <Input
                id={`social-${key}`}
                type="url"
                value={value.social_links[key] ?? ""}
                onChange={(event) => {
                  const links = { ...value.social_links };
                  if (event.target.value) links[key] = event.target.value;
                  else delete links[key];
                  setValue({ ...value, social_links: links });
                }}
                className="mt-2"
              />
            </div>
          ))}
          <Button disabled={pending}>{pending ? "Saving…" : "Save settings"}</Button>
          {message && <p role="status">{message}</p>}
        </form>
      )}
      {value && !query.error && <LogMaintenance />}
    </main>
  );
}
