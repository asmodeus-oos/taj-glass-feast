import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

import ar from "./ar.json";
import en from "./en.json";

export type Lang = "ar" | "en";
type Dict = Record<string, string>;

const DICTS: Record<Lang, Dict> = { ar, en };
const STORAGE_KEY = "taj.lang";

type I18nValue = {
  lang: Lang;
  dir: "rtl" | "ltr";
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: (key: keyof typeof ar, vars?: Record<string, string | number>) => string;
  /** Picks the Arabic or English field of a bilingual record. */
  pick: <T extends Record<string, unknown>>(row: T, field: string) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

function applyToDocument(lang: Lang) {
  const html = document.documentElement;
  html.setAttribute("lang", lang);
  html.setAttribute("dir", lang === "ar" ? "rtl" : "ltr");
}

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("ar");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "ar" || stored === "en") setLangState(stored);
  }, []);

  useEffect(() => {
    applyToDocument(lang);
  }, [lang]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const value = useMemo<I18nValue>(() => {
    const dict = DICTS[lang];
    const t: I18nValue["t"] = (key, vars) => {
      let out = dict[key as string] ?? (key as string);
      if (vars) {
        for (const [k, v] of Object.entries(vars)) out = out.replace(`{${k}}`, String(v));
      }
      return out;
    };
    return {
      lang,
      dir: lang === "ar" ? "rtl" : "ltr",
      setLang,
      toggleLang: () => setLang(lang === "ar" ? "en" : "ar"),
      t,
      pick: (row, field) => String(row[`${field}_${lang}`] ?? row[`${field}_en`] ?? ""),
    };
  }, [lang, setLang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
