import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { DirectionProvider } from "@radix-ui/react-direction";

import ar from "./ar.json";
import en from "./en.json";
import { cn } from "@/lib/utils";

export type Lang = "ar" | "en";
type Dict = Record<string, string>;

const DICTS: Record<Lang, Dict> = { ar, en };
export const STORAGE_KEY = "taj.lang";
export const COOKIE_KEY = "taj_lang";

/**
 * Runs synchronously before paint (inlined in document <head>) so direction and lang never flash.
 * Also synchronizes the cookie if only localStorage had it, ensuring SSR immediately picks it up.
 */
export const langBootstrapScript = `(function(){try{var k='${STORAGE_KEY}';var ck='${COOKIE_KEY}';var l=localStorage.getItem(k);if(!l){var m=document.cookie.match(/(?:^|;\\s*)${COOKIE_KEY}=(ar|en)/);if(m)l=m[1];}if(l==='ar'||l==='en'){var d=l==='ar'?'rtl':'ltr';var el=document.documentElement;el.setAttribute('lang',l);el.setAttribute('dir',d);if(document.body){document.body.setAttribute('dir',d);}try{document.cookie=ck+'='+l+'; path=/; max-age=31536000; SameSite=Lax';}catch(e){}}}catch(e){}})();`;

let currentLang: Lang = "ar";
const listeners = new Set<() => void>();

function getStoredLang(): Lang {
  if (typeof window === "undefined") return "ar";
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    if (val === "ar" || val === "en") return val;
    const m = document.cookie.match(/(?:^|;\s*)taj_lang=(ar|en)/);
    if (m) return m[1] as Lang;
  } catch {
    // Ignore storage/cookie read failures and fall back to Arabic.
  }
  return "ar";
}

if (typeof window !== "undefined") {
  currentLang = getStoredLang();
}

export function subscribeLang(onStoreChange: () => void) {
  listeners.add(onStoreChange);
  return () => {
    listeners.delete(onStoreChange);
  };
}

export function getLangSnapshot(): Lang {
  return currentLang;
}

export function getServerLangSnapshot(): Lang {
  try {
    // 1. Try tanstack-start:start-storage-context
    const startStorageKey = Symbol.for("tanstack-start:start-storage-context");
    const startStorage = (globalThis as any)[startStorageKey];
    const startCtx = startStorage?.getStore?.();
    const req = startCtx?.request;
    const cookie1 = req?.headers?.get?.("cookie");
    if (cookie1) {
      const m1 = cookie1.match(/(?:^|;\s*)taj_lang=(ar|en)/);
      if (m1 && (m1[1] === "ar" || m1[1] === "en")) return m1[1] as Lang;
    }

    // 2. Try tanstack-start:event-storage (H3 Event)
    const eventStorageKey = Symbol.for("tanstack-start:event-storage");
    const eventStorage = (globalThis as any)[eventStorageKey];
    const eventCtx = eventStorage?.getStore?.();
    const h3Req = eventCtx?.h3Event?.req;
    const cookie2 =
      (typeof h3Req?.headers?.get === "function" ? h3Req.headers.get("cookie") : null) ||
      h3Req?.headers?.cookie ||
      "";
    if (cookie2) {
      const m2 = cookie2.match(/(?:^|;\s*)taj_lang=(ar|en)/);
      if (m2 && (m2[1] === "ar" || m2[1] === "en")) return m2[1] as Lang;
    }
  } catch {
    // Ignore inability to read the request cookies during SSR bootstrap.
  }
  return "ar";
}

export function applyDocumentLang(lang: Lang) {
  if (typeof document === "undefined") return;
  const dir = lang === "ar" ? "rtl" : "ltr";
  const html = document.documentElement;
  html.setAttribute("lang", lang);
  html.setAttribute("dir", dir);
  if (document.body) {
    document.body.setAttribute("dir", dir);
  }
}

export function setLanguage(next: Lang) {
  if (next !== "ar" && next !== "en") return;
  if (currentLang === next) return;
  currentLang = next;
  try {
    localStorage.setItem(STORAGE_KEY, next);
    document.cookie = `${COOKIE_KEY}=${next}; path=/; max-age=31536000; SameSite=Lax`;
  } catch {
    // Ignore storage/cookie write failures (private mode, SSR).
  }
  applyDocumentLang(next);
  listeners.forEach((listener) => listener());
}

export type I18nValue = {
  lang: Lang;
  dir: "rtl" | "ltr";
  setLang: (lang: Lang) => void;
  toggleLang: () => void;
  t: (key: keyof typeof ar, vars?: Record<string, string | number>) => string;
  /** Picks the Arabic or English field of a bilingual record. */
  pick: <T extends Record<string, unknown>>(row: T, field: string) => string;
};

const I18nContext = createContext<I18nValue | null>(null);

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const lang = useSyncExternalStore(subscribeLang, getLangSnapshot, getServerLangSnapshot);
  const dir = lang === "ar" ? "rtl" : "ltr";

  // Ensure documentElement and body stay in sync immediately on mount and on lang change
  useEffect(() => {
    applyDocumentLang(lang);
  }, [lang]);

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
      dir,
      setLang: setLanguage,
      toggleLang: () => setLanguage(lang === "ar" ? "en" : "ar"),
      t,
      pick: (row, field) => {
        const val = row[`${field}_${lang}`] ?? row[`${field}_en`] ?? row[`${field}_ar`];
        return val != null ? String(val) : "";
      },
    };
  }, [lang, dir]);

  return (
    <I18nContext.Provider value={value}>
      <DirectionProvider dir={dir}>
        <div
          id="app-root"
          dir={dir}
          lang={lang}
          className={cn("min-h-screen text-foreground", lang === "ar" ? "font-ar" : "font-en")}
        >
          {children}
        </div>
      </DirectionProvider>
    </I18nContext.Provider>
  );
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
