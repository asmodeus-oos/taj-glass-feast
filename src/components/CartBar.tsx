import { useLocation } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { ShoppingBag } from "lucide-react";

import { useStorefront } from "@/components/storefront";
import { useI18n } from "@/i18n";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";

/** Elevated Liquid Glass Cart Bar (mobile/tablet). */
export function CartBar() {
  const { t, lang } = useI18n();
  const { count, total } = useCart();
  const { setCartDrawerOpen } = useStorefront();
  const { pathname } = useLocation();
  const onCart = pathname.endsWith("/cart");

  return (
    <AnimatePresence>
      {count > 0 && !onCart ? (
        <motion.div
          initial={{ y: 90, opacity: 0, scale: 0.95 }}
          animate={{ y: 0, opacity: 1, scale: 1 }}
          exit={{ y: 90, opacity: 0, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 340, damping: 28 }}
          className="cart-bar-safe fixed inset-x-0 z-40 px-4 lg:hidden"
        >
          <button
            type="button"
            onClick={() => setCartDrawerOpen(true)}
            className="glass-3 specular-glow group mx-auto flex w-full max-w-md items-center gap-3.5 rounded-full p-2.5 ps-3.5 shadow-2xl transition-transform duration-200 active:scale-98"
          >
            <div className="relative flex size-10 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-md transition-transform duration-200 group-hover:scale-105">
              <ShoppingBag className="size-5" />
              <span className="num absolute -top-1 flex size-5 items-center justify-center rounded-full bg-accent-secondary text-[11px] font-black text-black ring-2 ring-background ltr:-right-1 rtl:-left-1">
                {count}
              </span>
            </div>
            <div className="flex flex-col text-start">
              <span className="text-sm font-extrabold leading-tight text-foreground">
                {t("viewCart")}
              </span>
              <span className="text-xs text-muted-foreground">
                {count} {lang === "ar" ? "أصناف" : "items"}
              </span>
            </div>
            <div className="ms-auto flex items-center rounded-full bg-accent/10 px-3.5 py-1.5 dark:bg-accent/20">
              <span className="num text-sm font-black text-accent">{formatPrice(total, lang)}</span>
            </div>
          </button>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
