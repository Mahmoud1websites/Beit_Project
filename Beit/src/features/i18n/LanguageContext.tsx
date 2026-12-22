import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { DICTIONARIES, translate } from "./dictionaries";
import type { Language, TranslationKey } from "./dictionaries";
import { LanguageContext } from "./useLanguage";

const STORAGE_KEY = "beit_lang";

function readInitialLang(): Language {
  if (typeof window === "undefined") return "en";
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "ar" ? "ar" : "en";
  } catch {
    return "en";
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(readInitialLang);
  const isRtl = lang === "ar";
  const dir: "ltr" | "rtl" = isRtl ? "rtl" : "ltr";

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = dir;
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // Ignore storage errors in restricted contexts
    }
  }, [lang, dir]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((cur) => (cur === "en" ? "ar" : "en"));
  }, []);

  const dict = DICTIONARIES[lang];

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      translate(dict, key, vars),
    [dict]
  );

  const value = useMemo(
    () => ({ lang, dir, isRtl, dict, setLang, toggleLang, t }),
    [lang, dir, isRtl, dict, setLang, toggleLang, t]
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}
