import { createContext, useContext } from "react";
import type { Language, TranslationDictionary, TranslationKey } from "./dictionaries";

export type { Language, TranslationKey };

export type LanguageContextValue = {
  lang: Language;
  dir: "ltr" | "rtl";
  isRtl: boolean;
  dict: TranslationDictionary;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  /** Picks the text for the current language, for wording used in one place. */
  tx: (english: string, arabic: string) => string;
};

export const LanguageContext = createContext<LanguageContextValue | null>(null);

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }
  return ctx;
}
