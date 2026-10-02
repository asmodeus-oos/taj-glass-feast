import { Link } from "@tanstack/react-router";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Moon, Search, ShoppingBag, Sun } from "lucide-react";

import { UserAvatarMenu } from "@/components/UserAvatarMenu";
import { useStorefront } from "@/components/storefront";
import { useI18n } from "@/i18n";
import { useCart } from "@/lib/cart";
import { useTheme } from "@/lib/theme";

export function Header({ title, showBack = false }: { title?: string; showBack?: boolean }) {
  const { t, lang, toggleLang, dir } = useI18n();
  const { choice, cycle } = useTheme();
  const { count } = useCart();
  const { branchSlug, setSearchOpen, setCartDrawerOpen } = useStorefront();
  const BackIcon = dir === "rtl" ? ArrowRight : ArrowLeft;

  return (
    <header className="sticky top-0 z-50 overflow-visible px-3 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="glass-2 specular-glow relative mx-auto flex max-w-6xl items-center gap-1.5 sm:gap-2 px-3 sm:px-3.5 py-2 sm:py-2.5 transition-all duration-300 overflow-visible">
        {showBack ? (
          <Link
            to="/$branchSlug"
            params={{ branchSlug }}
            aria-label={t("back")}
            className="tap flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-transform duration-200 ease-out active:scale-90"
          >
            <BackIcon className="size-4.5 sm:size-5" />
          </Link>
        ) : null}

        <Link
          to="/$branchSlug"
          params={{ branchSlug }}
          className="me-auto flex min-w-0 items-center gap-2 sm:gap-2.5 transition-transform duration-200 active:scale-98"
        >
          <div className="relative flex size-8 sm:size-9 shrink-0 items-center justify-center rounded-xl bg-accent/10 p-1 ring-1 ring-accent/20">
            <img
              src="/food/logo.png"
              alt=""
              width={32}
              height={32}
              className="size-6 sm:size-7 object-contain drop-shadow-sm"
            />
          </div>
          <span className="truncate text-sm sm:text-base font-extrabold tracking-tight">
            {title ?? t("brand")}
          </span>
        </Link>

        <nav
          aria-label={lang === "ar" ? "روابط المنيو" : "Menu links"}
          className="hidden items-center gap-1 lg:flex"
        >
          <Link
            to="/$branchSlug"
            params={{ branchSlug }}
            hash="menu"
            className="tap inline-flex items-center rounded-full px-3 text-xs font-bold text-muted-foreground transition-colors hover:bg-foreground/6 hover:text-foreground"
          >
            {lang === "ar" ? "المنيو" : "Menu"}
          </Link>
          <Link
            to="/$branchSlug/account"
            params={{ branchSlug }}
            className="tap inline-flex items-center rounded-full px-3 text-xs font-bold text-muted-foreground transition-colors hover:bg-foreground/6 hover:text-foreground"
          >
            {lang === "ar" ? "طلباتي" : "My orders"}
          </Link>
        </nav>

        {/* Search Trigger */}
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          aria-label={t("search")}
          className="tap flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-all duration-200 active:scale-90"
        >
          <Search className="size-4.5 sm:size-5" />
        </button>

        {/* Theme Toggle (Light / Dark) — desktop; mobile uses the account menu */}
        <button
          type="button"
          onClick={cycle}
          aria-label={t("theme")}
          className="tap hidden size-9 shrink-0 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10 transition-all duration-200 active:scale-90 sm:flex sm:size-10"
        >
          <motion.span
            key={choice}
            initial={{ rotate: -60, scale: 0.8, opacity: 0 }}
            animate={{ rotate: 0, scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 350, damping: 20 }}
            className="flex"
          >
            {choice === "dark" ? (
              <Moon className="size-4.5 sm:size-5 text-accent-secondary" />
            ) : (
              <Sun className="size-4.5 sm:size-5 text-accent" />
            )}
          </motion.span>
        </button>

        {/* Language Toggle — desktop; mobile uses the account menu */}
        <button
          type="button"
          onClick={toggleLang}
          aria-label={t("language")}
          className="tap hidden size-9 shrink-0 items-center justify-center rounded-full text-[11px] font-black tracking-wider hover:bg-black/5 dark:hover:bg-white/10 transition-all duration-200 active:scale-90 sm:flex sm:size-10 sm:text-xs"
        >
          {lang === "ar" ? "EN" : "عربي"}
        </button>

        {/* Cart Trigger with Badge */}
        <button
          type="button"
          onClick={() => setCartDrawerOpen(true)}
          aria-label={t("cart")}
          className="tap relative flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-full bg-accent/10 hover:bg-accent/20 dark:bg-accent/15 dark:hover:bg-accent/25 transition-all duration-200 active:scale-90"
        >
          <ShoppingBag className="size-4.5 sm:size-5 text-accent" />
          {count > 0 ? (
            <motion.span
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              key={count}
              className="num absolute -top-1 flex size-5 items-center justify-center rounded-full bg-accent text-[11px] font-extrabold text-accent-foreground shadow-sm ltr:-right-1 rtl:-left-1"
            >
              {count}
            </motion.span>
          ) : null}
        </button>

        {/* User Account & Staff Dropdown Menu */}
        <UserAvatarMenu branchSlug={branchSlug} />
      </div>
    </header>
  );
}
