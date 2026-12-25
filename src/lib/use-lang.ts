import { useContext } from "react";
import { LanguageContext } from "./i18n-context";

export function useLang() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLang must be used inside LanguageProvider");
  return context;
}
