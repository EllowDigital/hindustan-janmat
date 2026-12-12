const recoveryKey = "hj-password-recovery";
const recoveryWindowMs = 60 * 60 * 1000;
export const emailCooldownSeconds = 60;

export function isPasswordEmailType(type: string | null): type is "invite" | "recovery" {
  return type === "invite" || type === "recovery";
}

export function rememberPasswordEmail() {
  try {
    window.sessionStorage.setItem(recoveryKey, String(Date.now()));
  } catch {
    // A verified callback still works when browser storage is unavailable.
  }
}

export function hasPasswordEmail() {
  try {
    const saved = Number(window.sessionStorage.getItem(recoveryKey));
    const age = Date.now() - saved;
    return saved > 0 && age >= 0 && age < recoveryWindowMs;
  } catch {
    return false;
  }
}

export function forgetPasswordEmail() {
  try {
    window.sessionStorage.removeItem(recoveryKey);
  } catch {
    // No credentials are stored in this marker.
  }
}

// Capture only intent before Supabase consumes the callback URL. The marker is
// never authorization: getUser and updateUser must still validate the session.
if (typeof window !== "undefined" && window.location.pathname === "/admin/reset-password") {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  if (
    isPasswordEmailType(hash.get("type")) &&
    hash.has("access_token") &&
    hash.has("refresh_token")
  ) {
    rememberPasswordEmail();
  }
}

export function passwordValidation(password: string, confirmation: string) {
  if (password !== confirmation) return "Passwords do not match.";
  if (password.length < 12) return "Use at least 12 characters for your password.";
  return null;
}

export function authFailureMessage(error: {
  code?: string | undefined;
  message?: string | undefined;
  status?: number | undefined;
}) {
  if (error.status === 429 || error.code?.includes("rate_limit"))
    return "Too many requests. Wait a few minutes before trying again.";
  if (error.code === "otp_expired")
    return "This email link has expired or was already used. Request a new link.";
  if (error.code === "weak_password")
    return "Choose a stronger password with at least 12 characters.";
  if (error.code === "same_password") return "Choose a different password from your current one.";
  if (error.code === "user_already_exists" || error.code === "email_exists")
    return "This email already has an account. Send a password reset from the staff list instead.";
  return "The request could not be completed. Check your connection and try again.";
}
