import { FormSkeleton } from "@/components/loading/Loaders";
import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { getSettings, saveSettings } from "@/lib/cms/settings.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Loader2, Save, RefreshCw } from "lucide-react";
import { MediaPicker } from "./MediaPicker";
import { LogMaintenance } from "./LogMaintenance";
import { CMSPageHeader, CMSPanel } from "./WorkspaceUI";
type Settings = Awaited<ReturnType<typeof getSettings>>;
const fieldLabels: Record<string, string> = {
  name_hi: "Publication name · Hindi",
  name_en: "Publication name · English",
  tagline: "Tagline",
  contact_email: "Contact email",
  contact_phone: "Contact phone",
  address: "Address",
  seo_description: "Default SEO description",
  footer: "Footer text",
};
export function SettingsPage() {
  const client = useQueryClient();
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
    if (query.data) setValue((previous) => previous ?? query.data);
  }, [query.data]);
  const mutation = useMutation({
    mutationFn: (input: Parameters<typeof save>[0]) => save(input),
    onSuccess: async (_, variables) => {
      client.setQueryData(["publication-settings"], variables.data);
      await client.invalidateQueries({ queryKey: ["published-news"] });
      setMessage("Settings saved.");
    },
  });
  const dirty = Boolean(
    value && query.data && JSON.stringify(value) !== JSON.stringify(query.data),
  );
  function field(
    key:
      | "name_hi"
      | "name_en"
      | "tagline"
      | "contact_email"
      | "contact_phone"
      | "address"
      | "seo_description"
      | "footer",
  ) {
    if (!value) return null;
    const long = ["address", "seo_description", "footer"].includes(key);
    const props = {
      id: key,
      value: value[key],
      onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
        setMessage("");
        setValue({ ...value, [key]: e.target.value });
      },
      className: "mt-2",
    };
    return (
      <div key={key}>
        <Label htmlFor={key}>{fieldLabels[key]}</Label>
        {long ? (
          <Textarea {...props} rows={3} />
        ) : (
          <Input
            {...props}
            type={key === "contact_email" ? "email" : key === "contact_phone" ? "tel" : "text"}
            required={key === "name_hi" || key === "name_en"}
          />
        )}
      </div>
    );
  }
  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl md:py-2">
      <CMSPageHeader
        title="Website settings"
        description="Manage your publication identity, reader contact details and public website defaults."
      />
      {query.error ? (
        <div role="alert" className="rounded-sm border border-destructive/30 bg-background p-5">
          Settings could not be loaded. Administrator permission is required.
          <Button variant="link" onClick={() => query.refetch()}>
            <RefreshCw /> Try again
          </Button>
        </div>
      ) : !value ? (
        <FormSkeleton fields={6} />
      ) : (
        <form
          className="space-y-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (!mutation.isPending) {
              setMessage("");
              mutation.mutate({ data: value });
            }
          }}
        >
          <fieldset disabled={mutation.isPending} className="space-y-6">
            <CMSPanel
              title="Publication identity"
              description="Your masthead and branding, in both languages."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                {field("name_hi")}
                {field("name_en")}
                <div className="sm:col-span-2">{field("tagline")}</div>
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
            </CMSPanel>
            <CMSPanel
              title="Reader contact"
              description="Contact information shown on the public website."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                {field("contact_email")}
                {field("contact_phone")}
                <div className="sm:col-span-2">{field("address")}</div>
              </div>
            </CMSPanel>
            <CMSPanel
              title="Website defaults"
              description="Default language, search descriptions and footer copy."
            >
              <div className="space-y-5">
                <div>
                  <Label htmlFor="default-language">Default language</Label>
                  <select
                    id="default-language"
                    className="mt-2 block w-full rounded-sm border border-input bg-background px-3 py-2 sm:max-w-xs"
                    value={value.default_language}
                    onChange={(e) =>
                      setValue({
                        ...value,
                        default_language: e.target.value === "en" ? "en" : "hi",
                      })
                    }
                  >
                    <option value="hi">Hindi</option>
                    <option value="en">English</option>
                  </select>
                </div>
                {field("seo_description")}
                {field("footer")}
              </div>
            </CMSPanel>
            <CMSPanel
              title="Social profiles"
              description="Use HTTPS links to your official publication accounts."
            >
              <div className="grid gap-5 sm:grid-cols-2">
                {["facebook", "instagram", "youtube", "x"].map((key) => (
                  <div key={key}>
                    <Label htmlFor={`social-${key}`} className="capitalize">
                      {key} URL
                    </Label>
                    <Input
                      id={`social-${key}`}
                      type="url"
                      placeholder="https://"
                      value={value.social_links[key] ?? ""}
                      onChange={(e) => {
                        const links = { ...value.social_links };
                        if (e.target.value) links[key] = e.target.value;
                        else delete links[key];
                        setValue({ ...value, social_links: links });
                      }}
                      className="mt-2"
                    />
                  </div>
                ))}
              </div>
            </CMSPanel>
          </fieldset>
          <div className="cms-savebar sticky bottom-0 z-20 grid gap-3 border border-border bg-background px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
            <div className="text-sm" role="status">
              {mutation.error ? (
                <p role="alert" className="text-destructive">
                  {mutation.error instanceof Error
                    ? mutation.error.message
                    : "Settings could not be saved. Try again."}
                </p>
              ) : (
                <p className="text-muted-foreground">
                  {mutation.isPending
                    ? "Saving settings…"
                    : message || (dirty ? "You have unsaved changes." : "All changes saved.")}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={!dirty || mutation.isPending}
                onClick={() => {
                  if (query.data) setValue(query.data);
                  setMessage("");
                  mutation.reset();
                }}
              >
                Discard changes
              </Button>
              <Button disabled={mutation.isPending || !dirty}>
                {mutation.isPending ? (
                  <Loader2 className="animate-spin motion-reduce:animate-none" />
                ) : (
                  <Save />
                )}
                {mutation.isPending ? "Saving…" : "Save settings"}
              </Button>
            </div>
          </div>
        </form>
      )}
      {value && !query.error && <LogMaintenance />}
    </div>
  );
}
