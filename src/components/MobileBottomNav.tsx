import { Link, useLocation } from "@tanstack/react-router";
import { Home, ReceiptText, Search, ShoppingBag, UtensilsCrossed } from "lucide-react";

import { useStorefront } from "@/components/storefront";
import { useI18n } from "@/i18n";
import { useCart } from "@/lib/cart";
import { cn } from "@/lib/utils";

/** Storefront navigation that keeps primary actions reachable one-handed on phones. */
export function MobileBottomNav() {
  const { branchSlug, setSearchOpen, setCartDrawerOpen } = useStorefront();
  const { count } = useCart();
  const { pathname } = useLocation();
  const { lang } = useI18n();
  const home = `/${branchSlug}`;
  const itemClass = (active: boolean) =>
    cn(
      "tap relative flex min-w-11 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-1 text-[10px] font-bold transition-colors",
      active ? "bg-accent/12 text-accent" : "text-muted-foreground active:bg-foreground/8",
    );

  return (
    <nav
      aria-label={lang === "ar" ? "التنقل الرئيسي" : "Primary navigation"}
      className="bottom-nav-safe fixed inset-x-0 bottom-0 z-40 border-t border-border/70 bg-background/88 px-2 backdrop-blur-xl lg:hidden"
    >
      <div className="mx-auto flex max-w-lg items-stretch gap-1">
        <Link to="/$branchSlug" params={{ branchSlug }} className={itemClass(pathname === home)}>
          <Home className="size-5" aria-hidden="true" />
          <span>{lang === "ar" ? "الرئيسية" : "Home"}</span>
        </Link>
        <Link
          to="/$branchSlug"
          params={{ branchSlug }}
          hash="menu"
          className={itemClass(pathname === home)}
        >
          <UtensilsCrossed className="size-5" aria-hidden="true" />
          <span>{lang === "ar" ? "المنيو" : "Menu"}</span>
        </Link>
        <button type="button" onClick={() => setSearchOpen(true)} className={itemClass(false)}>
          <Search className="size-5" aria-hidden="true" />
          <span>{lang === "ar" ? "بحث" : "Search"}</span>
        </button>
        <Link
          to="/$branchSlug/account"
          params={{ branchSlug }}
          className={itemClass(pathname.includes("/account") || pathname.includes("/order/"))}
        >
          <ReceiptText className="size-5" aria-hidden="true" />
          <span>{lang === "ar" ? "طلباتي" : "Orders"}</span>
        </Link>
        <button
          type="button"
          onClick={() => setCartDrawerOpen(true)}
          className={itemClass(pathname.endsWith("/cart"))}
        >
          <span className="relative">
            <ShoppingBag className="size-5" aria-hidden="true" />
            {count > 0 ? (
              <span className="num absolute -top-2 -end-2 flex size-4 items-center justify-center rounded-full bg-accent text-[9px] text-accent-foreground">
                {count}
              </span>
            ) : null}
          </span>
          <span>{lang === "ar" ? "السلة" : "Cart"}</span>
        </button>
      </div>
    </nav>
  );
}
