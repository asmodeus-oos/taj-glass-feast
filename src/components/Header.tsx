import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Moon, Search, ShoppingBag, Sun, SunMoon } from "lucide-react";

import { useStorefront } from "@/components/storefront";
import { useI18n } from "@/i18n";
import { useCart } from "@/lib/cart";
import { useTheme } from "@/lib/theme";

export function Header({ title, showBack = false }: { title?: string; showBack?: boolean }) {
  const { t, lang, toggleLang, dir } = useI18n();
  const { choice, cycle } = useTheme();
  const { count } = useCart();
  const { branchSlug, setSearchOpen } = useStorefront();
  const BackIcon = dir === "rtl" ? ArrowRight : ArrowLeft;

  return (
    <header className="sticky top-0 z-40 px-3 pt-3">
      <div className="glass mx-auto flex max-w-6xl items-center gap-2 px-3 py-2">
        {showBack ? (
          <Link
            to="/$branchSlug"
            params={{ branchSlug }}
            aria-label={t("back")}
            className="tap flex items-center justify-center rounded-sm transition-transform duration-200 ease-out active:scale-95"
          >
            <BackIcon className="size-5" />
          </Link>
        ) : null}

        <Link
          to="/$branchSlug"
          params={{ branchSlug }}
          className="me-auto flex min-w-0 items-center gap-2"
        >
          <img
            src="/food/logo.png"
            alt=""
            width={32}
            height={32}
            className="size-8 rounded-sm object-contain"
          />
          <span className="truncate font-bold">{title ?? t("brand")}</span>
        </Link>

        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label={t("search")}
          className="tap flex items-center justify-center rounded-sm transition-transform duration-200 ease-out active:scale-95"
        >
          <Search className="size-5" />
        </button>

        <button
          type="button"
          onClick={cycle}
          aria-label={t("theme")}
          className="tap flex items-center justify-center rounded-sm transition-transform duration-200 ease-out active:scale-95"
        >
          <motion.span
            key={choice}
            initial={{ rotate: -45, opacity: 0 }}
            animate={{ rotate: 0, opacity: 1 }}
            transition={{ duration: 0.2, ease: "easeOut" }}
            className="flex"
          >
            {choice === "light" ? (
              <Sun className="size-5" />
            ) : choice === "dark" ? (
              <Moon className="size-5" />
            ) : (
              <SunMoon className="size-5" />
            )}
          </motion.span>
        </button>

        <button
          type="button"
          onClick={toggleLang}
          aria-label={t("language")}
          className="tap rounded-sm px-1 text-sm font-bold transition-transform duration-200 ease-out active:scale-95"
        >
          {lang === "ar" ? "EN" : "ع"}
        </button>

        <Link
          to="/$branchSlug/cart"
          params={{ branchSlug }}
          aria-label={t("cart")}
          className="tap relative flex items-center justify-center rounded-sm transition-transform duration-200 ease-out active:scale-95"
        >
          <ShoppingBag className="size-5" />
          {count > 0 ? (
            <span className="num absolute -top-0.5 flex size-5 items-center justify-center rounded-full bg-accent text-[11px] font-bold text-accent-foreground ltr:-right-0.5 rtl:-left-0.5">
              {count}
            </span>
          ) : null}
        </Link>
      </div>
    </header>
  );
}
