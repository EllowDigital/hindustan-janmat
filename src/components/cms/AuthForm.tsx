import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { getStaffAccess } from "@/lib/cms/access.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LockKeyhole, ArrowLeft } from "lucide-react";

export function AuthForm({ mode }: { mode: "login" | "forgot" | "reset" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [recovery, setRecovery] = useState(false);
  const navigate = useNavigate();
  const checkAccess = useServerFn(getStaffAccess);
  useEffect(() => {
    if (mode !== "login") return;
    let active = true;
    // Keep staff signed in: an existing session goes straight to the CMS until they log out.
    void supabase.auth.getSession().then(({ data }) => {
      if (!active || !data.session) return;
      void checkAccess()
        .then(() => {
          if (active) void navigate({ to: "/admin", replace: true });
        })
        .catch(() => undefined);
    });
    return () => {
      active = false;
    };
  }, [mode, checkAccess, navigate]);
  useEffect(() => {
    if (mode !== "reset") return;
    const type = new URLSearchParams(window.location.hash.slice(1)).get("type");
    let active = true;
    const invitation = type === "invite" || type === "recovery";
    const verify = () => {
      void supabase.auth.getUser().then(({ data }) => {
        if (active) setRecovery(Boolean(data.user));
      });
    };
    const subscription = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || (invitation && event === "SIGNED_IN")) {
        // Auth callbacks must not await another Auth operation while its lock is held.
        setTimeout(verify, 0);
      }
    });
    if (invitation) verify();
    return () => {
      active = false;
      subscription.data.subscription.unsubscribe();
    };
  }, [mode]);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setPending(true);
    setError("");
    setMessage("");
    try {
      if (mode === "login") {
        const { error: failure } = await supabase.auth.signInWithPassword({ email, password });
        if (failure) throw new Error("Email or password is incorrect.");
        try {
          await checkAccess();
        } catch (failure) {
          await supabase.auth.signOut();
          throw failure;
        }
        await navigate({ to: "/admin" });
      } else if (mode === "forgot") {
        const { error: failure } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/admin/reset-password`,
        });
        if (failure) throw new Error("Reset email could not be sent. Please try again.");
        setMessage("If this staff email is registered, a password reset link will arrive shortly.");
      } else {
        if (!recovery)
          throw new Error("This recovery link is missing or expired. Request a new link.");
        if (password !== confirm) throw new Error("Passwords do not match.");
        if (password.length < 12) throw new Error("Use at least 12 characters for your password.");
        const { error: failure } = await supabase.auth.updateUser({ password });
        if (failure) throw new Error("Password could not be updated. Request a new link.");
        await supabase.auth.signOut();
        setPassword("");
        setConfirm("");
        setRecovery(false);
        setMessage("Password updated. You can now sign in.");
      }
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Please try again.");
    } finally {
      setPending(false);
    }
  }
  const title =
    mode === "login"
      ? "Editorial sign in"
      : mode === "forgot"
        ? "Reset your password"
        : "Choose a new password";
  return (
    <div className="min-h-screen bg-secondary flex flex-col">
      <header className="border-b border-border bg-background px-6 py-5">
        <Link to="/" className="font-serif text-xl font-bold text-primary">
          हिन्दुस्तान जनमत{" "}
          <span className="font-sans text-xs text-muted-foreground">EDITORIAL</span>
        </Link>
      </header>
      <main className="flex flex-1 items-start justify-center px-5 pt-16 md:pt-24">
        <section className="w-full max-w-md border-t-4 border-primary bg-background p-7">
          <LockKeyhole className="mb-5 size-7 text-primary" />
          <h1 className="text-2xl">{title}</h1>
          <p className="mb-7 mt-2 text-sm text-muted-foreground">Hindustan Janmat staff access</p>
          <form onSubmit={submit} className="space-y-5">
            {mode !== "reset" && (
              <div className="space-y-2">
                <Label htmlFor="email">Staff email</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
            )}
            {mode !== "forgot" && (
              <div className="space-y-2">
                <Label htmlFor="password">{mode === "reset" ? "New password" : "Password"}</Label>
                <Input
                  id="password"
                  type="password"
                  minLength={mode === "reset" ? 12 : 1}
                  autoComplete={mode === "reset" ? "new-password" : "current-password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}
            {mode === "reset" && (
              <div className="space-y-2">
                <Label htmlFor="confirm">Confirm password</Label>
                <Input
                  id="confirm"
                  type="password"
                  autoComplete="new-password"
                  required
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                />
              </div>
            )}
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
            {message && (
              <p role="status" className="text-sm text-foreground">
                {message}
              </p>
            )}
            <Button className="w-full" disabled={pending}>
              {pending
                ? "Please wait…"
                : mode === "login"
                  ? "Sign in"
                  : mode === "forgot"
                    ? "Send reset link"
                    : "Update password"}
            </Button>
          </form>
          <div className="mt-6 flex justify-between text-sm">
            {mode === "login" ? (
              <Link to="/admin/forgot-password" className="text-primary">
                Forgot password?
              </Link>
            ) : (
              <Link to="/admin/login" className="text-primary">
                Back to sign in
              </Link>
            )}
            <Link to="/" className="flex items-center gap-1 text-muted-foreground">
              <ArrowLeft className="size-3" />
              Newsroom
            </Link>
          </div>
          {mode === "login" && (
            <Link to="/admin/setup" className="mt-5 block text-sm text-muted-foreground">
              First administrator setup
            </Link>
          )}
        </section>
      </main>
    </div>
  );
}
