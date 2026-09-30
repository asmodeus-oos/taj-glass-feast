import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

export type ThemeChoice = "light" | "dark";
const STORAGE_KEY = "taj.theme";

type ThemeValue = {
  choice: ThemeChoice;
  resolved: "light" | "dark";
  setChoice: (choice: ThemeChoice) => void;
  cycle: () => void;
};

const ThemeContext = createContext<ThemeValue | null>(null);

function systemPrefersDark() {
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: dark)").matches;
}

/** Runs before paint (inlined in the document head) so the theme never flashes. */
export const themeBootstrapScript = `(function(){try{var c=localStorage.getItem('${STORAGE_KEY}')||(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light');var d=c==='dark';document.documentElement.setAttribute('data-theme',d?'dark':'light');var l=localStorage.getItem('taj.lang')||'ar';document.documentElement.setAttribute('lang',l);document.documentElement.setAttribute('dir',l==='ar'?'rtl':'ltr');}catch(e){}})();`;

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [choice, setChoiceState] = useState<ThemeChoice>("light");
  const [resolved, setResolved] = useState<"light" | "dark">("light");

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY) as ThemeChoice | null;
    if (stored === "light" || stored === "dark") {
      setChoiceState(stored);
    } else {
      const prefersDark = systemPrefersDark();
      setChoiceState(prefersDark ? "dark" : "light");
    }
  }, []);

  useEffect(() => {
    const mode = choice === "dark" ? "dark" : "light";
    setResolved(mode);
    document.documentElement.setAttribute("data-theme", mode);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", mode === "dark" ? "#14100F" : "#FBF7F2");
  }, [choice]);

  const setChoice = useCallback((next: ThemeChoice) => {
    setChoiceState(next);
    window.localStorage.setItem(STORAGE_KEY, next);
  }, []);

  const value = useMemo<ThemeValue>(
    () => ({
      choice,
      resolved,
      setChoice,
      cycle: () => setChoice(choice === "light" ? "dark" : "light"),
    }),
    [choice, resolved, setChoice],
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used inside ThemeProvider");
  return ctx;
}
