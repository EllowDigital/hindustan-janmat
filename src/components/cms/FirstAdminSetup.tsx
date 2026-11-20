import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { MailCheck, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { inviteFirstAdmin } from "@/lib/cms/bootstrap.functions";

export function FirstAdminSetup() {
  const invite = useServerFn(inviteFirstAdmin);
  const [email, setEmail] = useState("");
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await invite({ data: { email } });
      setSent(true);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Please try again.");
    } finally {
      setPending(false);
    }
  }
  return (
    <div className="min-h-screen bg-secondary">
      <header className="border-b border-border bg-background px-6 py-5">
        <Link to="/" className="font-serif text-xl font-bold text-primary">
          हिन्दुस्तान जनमत{" "}
          <span className="font-sans text-xs text-muted-foreground">EDITORIAL</span>
        </Link>
      </header>
      <main className="mx-auto w-full max-w-md px-5 pt-16 md:pt-24">
        <section className="border-t-4 border-primary bg-background p-7">
          <ShieldCheck className="mb-5 size-7 text-primary" />
          <h1 className="text-2xl">First administrator</h1>
          {sent ? (
            <div className="mt-6 space-y-5">
              <MailCheck className="size-8 text-primary" />
              <p role="status">
                Invitation sent. Check your email to choose your password privately.
              </p>
              <Button asChild className="w-full">
                <Link to="/admin/login">Staff sign in</Link>
              </Button>
            </div>
          ) : (
            <form onSubmit={submit} className="mt-7 space-y-5">
              <div className="space-y-2">
                <Label htmlFor="setup-email">Approved administrator email</Label>
                <Input
                  id="setup-email"
                  type="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              <Button className="w-full" disabled={pending}>
                {pending ? "Sending…" : "Send private invitation"}
              </Button>
            </form>
          )}
          <Link to="/admin/login" className="mt-6 block text-sm text-primary">
            Back to sign in
          </Link>
        </section>
      </main>
    </div>
  );
}
