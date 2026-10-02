import { AnimatePresence, motion } from "framer-motion";
import { Search, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { ItemCard } from "@/components/ItemCard";
import { useStorefront } from "@/components/storefront";
import { useI18n } from "@/i18n";
import { useModalA11y } from "@/hooks/use-modal-a11y";
import { flattenItems } from "@/lib/menu";
import type { Category } from "@/lib/types";

const RECENT_KEY = "taj.recent";

export function SearchOverlay({ menu }: { menu: Category[] | undefined }) {
  const { searchOpen, setSearchOpen, openItem } = useStorefront();
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);

  // Escape, scroll-lock, focus-in and the Tab focus trap (A11Y-2).
  useModalA11y(searchOpen, () => setSearchOpen(false), { initialFocusRef: panelRef });

  useEffect(() => {
    try {
      setRecent(JSON.parse(window.localStorage.getItem(RECENT_KEY) ?? "[]"));
    } catch {
      /* ignore */
    }
  }, []);

  const remember = (value: string) => {
    const term = value.trim();
    if (term.length < 2) return;
    const next = [term, ...recent.filter((r) => r !== term)].slice(0, 6);
    setRecent(next);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
  };

  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (term.length < 1) return [];
    return flattenItems(menu)
      .filter(({ item }) =>
        [item.name_ar, item.name_en, item.description_ar, item.description_en]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(term)),
      )
      .slice(0, 24);
  }, [menu, query]);

  return (
    <AnimatePresence>
      {searchOpen ? (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          role="dialog"
          aria-modal="true"
          aria-label={t("search")}
          className="fixed inset-0 z-50 overflow-y-auto bg-background/85 backdrop-blur-2xl"
        >
          <div ref={panelRef} className="mx-auto max-w-4xl space-y-6 p-4 pt-6 outline-none">
            <div className="glass-2 specular-glow flex items-center gap-3 px-4 py-3 rounded-2xl shadow-xl">
              <Search className="size-5 shrink-0 text-accent" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onBlur={() => remember(query)}
                placeholder={t("searchPlaceholder")}
                aria-label={t("search")}
                className="min-w-0 flex-1 bg-transparent py-1 text-base outline-none placeholder:text-muted-foreground"
              />
              <button
                type="button"
                onClick={() => {
                  remember(query);
                  setSearchOpen(false);
                }}
                aria-label={t("back")}
                className="tap flex size-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-colors"
              >
                <X className="size-5" />
              </button>
            </div>

            {query.trim().length === 0 && recent.length > 0 ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold tracking-tight">{t("recentSearches")}</h2>
                  <button
                    type="button"
                    className="text-xs font-bold text-accent hover:underline"
                    onClick={() => {
                      setRecent([]);
                      window.localStorage.removeItem(RECENT_KEY);
                    }}
                  >
                    {t("clear")}
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {recent.map((term) => (
                    <button
                      key={term}
                      type="button"
                      onClick={() => setQuery(term)}
                      className="glass-1 hover:border-accent/40 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all"
                    >
                      {term}
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            {query.trim().length > 0 ? (
              results.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {results.map(({ item }, i) => (
                    <ItemCard
                      key={item.id}
                      item={item}
                      index={i}
                      onSelect={(picked) => {
                        remember(query);
                        openItem(picked);
                      }}
                    />
                  ))}
                </div>
              ) : (
                <p className="py-16 text-center text-muted-foreground">{t("noResults")}</p>
              )
            ) : null}
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
