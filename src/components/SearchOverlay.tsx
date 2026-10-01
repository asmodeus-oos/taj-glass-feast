import { AnimatePresence, motion } from "framer-motion";
import { Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ItemCard } from "@/components/ItemCard";
import { useStorefront } from "@/components/storefront";
import { useI18n } from "@/i18n";
import { flattenItems } from "@/lib/menu";
import type { Category } from "@/lib/types";

const RECENT_KEY = "taj.recent";

export function SearchOverlay({ menu }: { menu: Category[] | undefined }) {
  const { searchOpen, setSearchOpen, openItem } = useStorefront();
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<string[]>([]);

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
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 overflow-y-auto bg-background/95 backdrop-blur-xl"
        >
          <div className="mx-auto max-w-6xl space-y-5 p-4">
            <div className="glass flex items-center gap-2 px-3 py-2">
              <Search className="size-5 shrink-0 text-muted-foreground" />
              {/* eslint-disable-next-line jsx-a11y/no-autofocus */}
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onBlur={() => remember(query)}
                placeholder={t("searchPlaceholder")}
                aria-label={t("search")}
                className="min-w-0 flex-1 bg-transparent py-2 outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  remember(query);
                  setSearchOpen(false);
                }}
                aria-label={t("back")}
                className="tap flex items-center justify-center"
              >
                <X className="size-5" />
              </button>
            </div>

            {query.trim().length === 0 && recent.length > 0 ? (
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold">{t("recentSearches")}</h2>
                  <button
                    type="button"
                    className="text-sm text-accent"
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
                      className="tap rounded-sm border border-border bg-card px-3 py-2 text-sm"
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
