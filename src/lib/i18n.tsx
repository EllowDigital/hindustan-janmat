import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { dictionary, type Lang, type TranslationKey } from "./translations";

const STORAGE_KEY = "hj-ui-lang";

/** Saved language for client-side loaders; the server always renders Hindi first. */
export function storedLang(): Lang {
  if (typeof window === "undefined") return "hi";
  const saved = window.localStorage.getItem(STORAGE_KEY);
  return saved === "en" ? "en" : "hi";
}

type Ctx = { lang: Lang; setLang: (l: Lang) => void; t: (k: TranslationKey) => string };

const LanguageContext = createContext<Ctx | null>(null);

/** Interface language only. Article content keeps its own language (see Article.lang). */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("hi");

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "hi" || saved === "en") setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    window.localStorage.setItem(STORAGE_KEY, l);
  }, []);

  const t = useCallback((k: TranslationKey) => dictionary[lang][k], [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLang must be used inside LanguageProvider");
  return ctx;
}
