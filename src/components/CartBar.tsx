import { Link, useLocation } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";

import { useStorefront } from "@/components/storefront";
import { useI18n } from "@/i18n";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";

/** Sticky glass cart bar (mobile/tablet); the desktop cart panel lives on the home page. */
export function CartBar() {
  const { t, lang } = useI18n();
  const { count, total } = useCart();
  const { branchSlug } = useStorefront();
  const { pathname } = useLocation();
  const onCart = pathname.endsWith("/cart");

  return (
    <AnimatePresence>
      {count > 0 && !onCart ? (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 320, damping: 30 }}
          className="fixed inset-x-0 bottom-0 z-40 px-3 pb-3 lg:hidden"
        >
          <Link
            to="/$branchSlug/cart"
            params={{ branchSlug }}
            className="glass mx-auto flex max-w-6xl items-center gap-3 px-4 py-3"
          >
            <span className="num flex size-8 items-center justify-center rounded-full bg-accent text-sm font-bold text-accent-foreground">
              {count}
            </span>
            <span className="font-semibold">{t("viewCart")}</span>
            <span className="num ms-auto font-bold text-accent">{formatPrice(total, lang)}</span>
          </Link>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
