import { useState, useEffect, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { submitContact } from "@/lib/public-submissions.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useLang } from "@/lib/use-lang";
import { absoluteSiteUrl } from "@/lib/site-url";
export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "संपर्क | Contact — Hindustan Janmat" },
      { name: "description", content: "Contact the Hindustan Janmat editorial team." },
      { property: "og:title", content: "Contact Hindustan Janmat" },
      {
        property: "og:description",
        content: "Send a message to the Hindustan Janmat editorial team.",
      },
      { property: "og:type", content: "website" },
      { property: "og:url", content: absoluteSiteUrl("/contact") },
      { name: "twitter:card", content: "summary" },
    ],
    links: [{ rel: "canonical", href: absoluteSiteUrl("/contact") }],
  }),
  component: Contact,
});
function Contact() {
  const send = useServerFn(submitContact);
  const { lang } = useLang();
  const [startedAt, setStartedAt] = useState(0),
    [pending, setPending] = useState(false),
    [sent, setSent] = useState(false),
    [error, setError] = useState("");
  const [value, setValue] = useState({
    name: "",
    email: "",
    subject: "",
    message: "",
    website: "",
  });
  useEffect(() => setStartedAt(Date.now()), []);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await send({ data: { ...value, startedAt } });
      setSent(true);

      setValue({ name: "", email: "", subject: "", message: "", website: "" });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Please try again.");
    } finally {
      setPending(false);
    }
  }
  return (
    <main className="container-news py-10">
      <h1 className="mb-8 text-3xl">{lang === "hi" ? "संपर्क करें" : "Contact the newsroom"}</h1>
      {sent ? (
        <p role="status" className="border-y border-border py-12">
          {lang === "hi"
            ? "आपका संदेश प्राप्त हुआ। धन्यवाद।"
            : "Your message has been received. Thank you."}
        </p>
      ) : (
        <form onSubmit={submit} className="max-w-2xl space-y-5">
          {(["name", "email", "subject"] as const).map((field) => (
            <div key={field}>
              <Label htmlFor={`contact-${field}`}>
                {
                  {
                    name: lang === "hi" ? "नाम" : "Name",
                    email: lang === "hi" ? "ईमेल" : "Email",
                    subject: lang === "hi" ? "विषय" : "Subject",
                  }[field]
                }
              </Label>
              <Input
                id={`contact-${field}`}
                type={field === "email" ? "email" : "text"}
                required
                maxLength={field === "name" ? 200 : field === "email" ? 254 : 300}
                value={value[field]}
                onChange={(event) => setValue({ ...value, [field]: event.target.value })}
                className="mt-2"
              />
            </div>
          ))}
          <div>
            <Label htmlFor="contact-message">{lang === "hi" ? "संदेश" : "Message"}</Label>
            <Textarea
              id="contact-message"
              required
              minLength={10}
              maxLength={5000}
              rows={7}
              value={value.message}
              onChange={(event) => setValue({ ...value, message: event.target.value })}
              className="mt-2"
            />
          </div>
          <div className="hidden" aria-hidden="true">
            <Input
              tabIndex={-1}
              autoComplete="off"
              aria-label="Website"
              value={value.website}
              onChange={(event) => setValue({ ...value, website: event.target.value })}
            />
          </div>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <Button disabled={pending || !startedAt}>
            {pending
              ? lang === "hi"
                ? "भेज रहे हैं…"
                : "Sending…"
              : lang === "hi"
                ? "संदेश भेजें"
                : "Send message"}
          </Button>
        </form>
      )}
    </main>
  );
}
