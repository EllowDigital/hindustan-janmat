import type { Lang } from "./translations";

export const LANG_STORAGE_KEY = "hj-ui-lang";

/** Saved language for client-side loaders; the server always renders Hindi first. */
export function storedLang(): Lang {
  if (typeof window === "undefined") return "hi";
  const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
  return saved === "en" ? "en" : "hi";
}
