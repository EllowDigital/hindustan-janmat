import {
  authFailureMessage,
  emailCooldownSeconds,
  forgetPasswordEmail,
  hasPasswordEmail,
  isPasswordEmailType,
  passwordValidation,
  rememberPasswordEmail,
} from "@/lib/cms/auth-recovery";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/public-client";
import { getStaffAccess } from "@/lib/cms/access.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { LockKeyhole, ArrowLeft, Eye, EyeOff, LoaderCircle } from "lucide-react";

export function AuthForm({ mode }: { mode: "login" | "forgot" | "reset" }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [recovery, setRecovery] = useState(false);
  const [checking, setChecking] = useState(mode === "reset");
  const [currentPassword, setCurrentPassword] = useState("");
  const [needsCurrentPassword, setNeedsCurrentPassword] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const navigate = useNavigate();
  const checkAccess = useServerFn(getStaffAccess);
  useEffect(() => {
    if (mode !== "login") return;
    let active = true;
    // Keep staff signed in: an existing session goes straight to the CMS until they log out.
    void supabase.auth.getUser().then(({ data }) => {
      if (!active || !data.user) return;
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
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => Math.max(0, value - 1)), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);
  useEffect(() => {
    if (mode !== "reset") return;
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.slice(1));
    const type = hash.get("type") ?? url.searchParams.get("type");
    let active = true;
    const invitation = isPasswordEmailType(type);
    let busy = false;
    let callbackHandled = false;
    const verify = async () => {
      if (busy) return;
      busy = true;
      try {
        if (hash.has("error") || url.searchParams.has("error")) {
          forgetPasswordEmail();
          throw new Error("This email link has expired or was already used. Request a new link.");
        }
        const tokenHash = url.searchParams.get("token_hash");
        if (!callbackHandled && tokenHash && isPasswordEmailType(type)) {
          callbackHandled = true;
          const result = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
          if (result.error) throw new Error(authFailureMessage(result.error));
          rememberPasswordEmail();
        }
        let result = await supabase.auth.getUser();
        const code = url.searchParams.get("code");
        if (!callbackHandled && !result.data.user && code) {
          callbackHandled = true;
          const exchanged = await supabase.auth.exchangeCodeForSession(code);
          if (exchanged.error) throw new Error(authFailureMessage(exchanged.error));
          result = await supabase.auth.getUser();
        }
        if (!active) return;
        if (result.error || !result.data.user)
          throw new Error(
            "This email link is missing, expired or already used. Request a new link.",
          );
        setNeedsCurrentPassword(!hasPasswordEmail() && !invitation);
        setRecovery(true);
        setError("");
        window.history.replaceState(window.history.state, "", url.pathname);
      } catch (failure) {
        if (active) {
          setRecovery(false);
          setError(failure instanceof Error ? failure.message : "Request a new password link.");
        }
      } finally {
        busy = false;
        if (active) setChecking(false);
      }
    };
    const subscription = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY" || (invitation && event === "SIGNED_IN")) {
        rememberPasswordEmail();
        // Auth callbacks must not await another Auth operation while its lock is held.
        setTimeout(() => {
          void verify();
        }, 0);
      }
    });
    void verify();
    return () => {
      active = false;
      subscription.data.subscription.unsubscribe();
    };
  }, [mode]);
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (pending || (mode === "forgot" && cooldown > 0)) return;
    setPending(true);
    setError("");
    setMessage("");
    try {
      if (mode === "login") {
        const { error: failure } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (failure)
          throw new Error(
            failure.code === "invalid_credentials"
              ? "Email or password is incorrect."
              : authFailureMessage(failure),
          );
        try {
          await checkAccess();
        } catch (failure) {
          await supabase.auth.signOut();
          throw failure;
        }
        await navigate({ to: "/admin" });
      } else if (mode === "forgot") {
        setCooldown(emailCooldownSeconds);
        const { error: failure } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/admin/reset-password`,
        });
        if (failure) throw new Error(authFailureMessage(failure));
        setMessage("If this staff email is registered, a password reset link will arrive shortly.");
      } else {
        if (!recovery)
          throw new Error("This recovery link is missing or expired. Request a new link.");
        const validation = passwordValidation(password, confirm);
        if (validation) throw new Error(validation);
        const { error: failure } = await supabase.auth.updateUser({
          password,
          ...(needsCurrentPassword ? { current_password: currentPassword } : {}),
        });
        if (failure) throw new Error(authFailureMessage(failure));
        forgetPasswordEmail();
        setPassword("");
        setConfirm("");
        setCurrentPassword("");
        await checkAccess();
        await navigate({ to: "/admin", replace: true });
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
          {checking && (
            <p role="status" className="mb-5 flex items-center gap-2 text-sm">
              <LoaderCircle className="size-4 animate-spin" />
              Checking your email link…
            </p>
          )}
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
            {mode === "reset" && needsCurrentPassword && recovery && (
              <div className="space-y-2">
                <Label htmlFor="current-password">Current password</Label>
                <Input
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                />
              </div>
            )}
            {mode !== "forgot" && (
              <div className="space-y-2">
                <Label htmlFor="password">{mode === "reset" ? "New password" : "Password"}</Label>
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  minLength={mode === "reset" ? 12 : 1}
                  autoComplete={mode === "reset" ? "new-password" : "current-password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((value) => !value)}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  {showPassword ? "Hide" : "Show"}
                </Button>
              </div>
            )}
            {mode === "reset" && (
              <div className="space-y-2">
                <Label htmlFor="confirm">Confirm password</Label>
                <Input
                  id="confirm"
                  type={showPassword ? "text" : "password"}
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
            <Button
              className="w-full"
              disabled={
                pending ||
                checking ||
                (mode === "reset" && !recovery) ||
                (mode === "forgot" && cooldown > 0)
              }
            >
              {pending && <LoaderCircle className="size-4 animate-spin" />}
              {pending
                ? "Please wait…"
                : mode === "login"
                  ? "Sign in"
                  : mode === "forgot"
                    ? cooldown > 0
                      ? `Resend in ${cooldown}s`
                      : message
                        ? "Send another reset link"
                        : "Send reset link"
                    : "Update password"}
            </Button>
          </form>
          {mode === "reset" && !checking && !recovery && (
            <Button asChild className="mt-5 w-full" variant="outline">
              <Link to="/admin/forgot-password">Request a new email link</Link>
            </Button>
          )}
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
