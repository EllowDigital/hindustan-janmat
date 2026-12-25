import { useCallback, useEffect, useState, type ReactNode } from "react";
import { dictionary, type Lang, type TranslationKey } from "./translations";
import { LANG_STORAGE_KEY } from "./i18n-storage";
import { LanguageContext } from "./i18n-context";

/** Interface language only. Article content keeps its own language (see Article.lang). */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("hi");

  useEffect(() => {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === "hi" || saved === "en") setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => {
    setLangState(l);
    window.localStorage.setItem(LANG_STORAGE_KEY, l);
  }, []);

  const t = useCallback((k: TranslationKey) => dictionary[lang][k], [lang]);

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>{children}</LanguageContext.Provider>
  );
}
