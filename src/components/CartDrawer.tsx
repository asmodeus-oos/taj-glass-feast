import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChevronRight,
  MessageSquare,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  Undo2,
  X,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useStorefront } from "@/components/storefront";
import { useI18n } from "@/i18n";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { flattenItems } from "@/lib/menu";
import type { Category } from "@/lib/types";
import { validateCoupon } from "@/lib/orders.functions";
import { cn } from "@/lib/utils";

export function CartDrawer({ menu }: { menu?: Category[] | undefined }) {
  const { t, lang, pick, dir } = useI18n();
  const { cartDrawerOpen, setCartDrawerOpen, branchSlug, openItem } = useStorefront();
  const cart = useCart();
  const validatePromoFn = useServerFn(validateCoupon);

  const [promoCode, setPromoCode] = useState("");
  const [isValidatingPromo, setIsValidatingPromo] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");

  // Quick upsell recommendations (Drinks, Desserts, Starters)
  const upsellItems = useMemo(() => {
    if (!menu) return [];
    const flat = flattenItems(menu);
    // Find items in categories like Beverages/Drinks or Starters that aren't already in cart
    const cartItemIds = new Set(cart.lines.map((l) => l.itemId));
    const candidates = flat
      .filter(({ item }) => !cartItemIds.has(item.id) && item.is_available)
      .map(({ item }) => item);

    // Prefer drinks/starters if present
    const beverageOrSides = candidates.filter(
      (i) =>
        i.name_en.toLowerCase().includes("juice") ||
        i.name_en.toLowerCase().includes("drink") ||
        i.name_en.toLowerCase().includes("naan") ||
        i.name_en.toLowerCase().includes("samosa") ||
        i.name_ar.includes("عصير") ||
        i.name_ar.includes("نان") ||
        i.name_ar.includes("سمبوسة"),
    );

    return (beverageOrSides.length > 0 ? beverageOrSides : candidates).slice(0, 3);
  }, [menu, cart.lines]);

  const handleApplyPromo = async () => {
    const code = promoCode.trim().toUpperCase();
    if (!code) return;
    setIsValidatingPromo(true);
    setPromoError(null);
    try {
      const res = await validatePromoFn({ data: { code, subtotal: cart.subtotal } });
      if (res.valid) {
        cart.applyPromo(res.code || code, res.discount);
        toast.success(t("promoApplied", { code: res.code || code }));
        setPromoCode("");
      } else {
        setPromoError(res.message || t("promoInvalid"));
        toast.error(res.message || t("promoInvalid"));
      }
    } catch {
      const fallbackOk = cart.applyPromo(code);
      if (fallbackOk) {
        toast.success(t("promoApplied", { code }));
        setPromoCode("");
      } else {
        setPromoError(t("promoInvalid"));
        toast.error(t("promoInvalid"));
      }
    } finally {
      setIsValidatingPromo(false);
    }
  };

  const handleSaveNote = (lineId: string) => {
    cart.updateLine(lineId, { notes: noteText });
    setEditingNoteId(null);
    setNoteText("");
  };

  return (
    <AnimatePresence>
      {cartDrawerOpen && (
        <div className="fixed inset-0 z-50 flex overflow-hidden">
          {/* Backdrop Blur */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setCartDrawerOpen(false)}
            className="fixed inset-0 bg-black/60 backdrop-blur-md"
            aria-hidden="true"
          />

          {/* Slide-over Drawer Panel */}
          <motion.aside
            dir={dir}
            initial={{ x: dir === "rtl" ? "-100%" : "100%" }}
            animate={{ x: 0 }}
            exit={{ x: dir === "rtl" ? "-100%" : "100%" }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            className="relative z-10 flex h-full w-full max-w-md flex-col glass-3 shadow-2xl backdrop-blur-2xl border-border ms-auto border-s"
            aria-label={t("cart")}
          >
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex size-9 items-center justify-center rounded-xl bg-accent/15 text-accent">
                  <ShoppingBag className="size-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-foreground">{t("cart")}</h2>
                  <p className="text-xs text-muted-foreground">
                    {cart.count} {cart.count === 1 ? t("items").slice(0, -1) : t("items")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setCartDrawerOpen(false)}
                aria-label={t("back")}
                className="tap flex size-9 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
              >
                <X className="size-5" />
              </button>
            </div>

            {/* Free Delivery Progress Bar */}
            <div className="border-b border-border/40 bg-accent/5 px-5 py-3">
              <div className="flex items-center justify-between text-xs font-bold mb-1.5">
                <span className="flex items-center gap-1.5 text-foreground">
                  <Truck className="size-3.5 text-accent" />
                  {cart.isFreeDelivery
                    ? lang === "ar"
                      ? "مبروك! حصلت على توصيل مجاني"
                      : "You unlocked Free Delivery!"
                    : lang === "ar"
                      ? `أضف ${formatPrice(cart.freeDeliveryRemaining, lang)} للتوصيل المجاني`
                      : `Add ${formatPrice(cart.freeDeliveryRemaining, lang)} for Free Delivery`}
                </span>
                <span className="num text-accent">{cart.freeDeliveryProgress}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-border/60">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${cart.freeDeliveryProgress}%` }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  className={cn(
                    "h-full rounded-full transition-all",
                    cart.isFreeDelivery
                      ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                      : "bg-linear-to-r from-accent to-accent-secondary",
                  )}
                />
              </div>
            </div>

            {/* Undo Banner if item recently removed */}
            <AnimatePresence>
              {cart.lastRemovedLine && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="flex items-center justify-between bg-accent-secondary/15 px-5 py-2.5 text-xs font-bold text-foreground border-b border-accent-secondary/30"
                >
                  <span className="truncate">
                    {lang === "ar" ? "تم حذف الوجبة من السلة" : "Item removed from cart"}
                  </span>
                  <button
                    type="button"
                    onClick={cart.undoRemove}
                    className="tap inline-flex items-center gap-1 text-accent font-extrabold hover:underline"
                  >
                    <Undo2 className="size-3.5" />
                    {lang === "ar" ? "تراجع" : "Undo"}
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Cart Body */}
            {cart.lines.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                <div className="glass flex size-20 items-center justify-center rounded-full mb-4">
                  <ShoppingBag className="size-8 text-accent/60" />
                </div>
                <h3 className="text-base font-extrabold">{t("emptyCartTitle")}</h3>
                <p className="mt-1 text-xs text-muted-foreground max-w-xs">{t("emptyCartBody")}</p>
                <button
                  type="button"
                  onClick={() => setCartDrawerOpen(false)}
                  className="tap mt-5 rounded-full bg-accent px-6 py-2.5 text-xs font-extrabold text-accent-foreground shadow-md transition-all hover:scale-105 active:scale-95"
                >
                  {t("browseMenu")}
                </button>
              </div>
            ) : (
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {/* Cart Lines */}
                <ul className="space-y-2.5">
                  {cart.lines.map((line) => (
                    <li
                      key={line.lineId}
                      className="glass-card flex flex-col gap-2 rounded-2xl p-3 shadow-xs transition-colors"
                    >
                      <div className="flex gap-3">
                        {line.image_url ? (
                          <img
                            src={line.image_url}
                            alt={pick(line, "name")}
                            className="size-16 shrink-0 rounded-xl object-cover ring-1 ring-border"
                          />
                        ) : null}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-start justify-between gap-1">
                            <h4 className="font-bold text-sm leading-tight text-foreground">
                              {pick(line, "name")}
                            </h4>
                            <span className="num font-extrabold text-accent text-sm shrink-0">
                              {formatPrice(line.unitPrice * line.quantity, lang)}
                            </span>
                          </div>

                          <p className="mt-0.5 text-[11px] text-muted-foreground truncate">
                            {[
                              lang === "ar" ? line.variantLabelAr : line.variantLabelEn,
                              ...(lang === "ar" ? line.optionLabelsAr : line.optionLabelsEn),
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>

                          {line.notes ? (
                            <p className="mt-1 text-[11px] italic text-muted-foreground bg-muted/40 rounded-sm px-2 py-0.5">
                              {line.notes}
                            </p>
                          ) : null}
                        </div>
                      </div>

                      {/* Line Actions (Stepper, Note, Remove) */}
                      <div className="flex items-center justify-between border-t border-border/40 pt-2 text-xs">
                        <div className="flex items-center gap-1 rounded-full border border-border bg-background/60 px-1.5 py-0.5">
                          <button
                            type="button"
                            aria-label="Decrease"
                            className="tap flex size-6 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                            onClick={() =>
                              line.quantity > 1
                                ? cart.updateLine(line.lineId, { quantity: line.quantity - 1 })
                                : cart.removeLine(line.lineId)
                            }
                          >
                            <Minus className="size-3" />
                          </button>
                          <span className="num w-6 text-center font-bold text-xs">
                            {line.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label="Increase"
                            className="tap flex size-6 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                            onClick={() =>
                              cart.updateLine(line.lineId, { quantity: line.quantity + 1 })
                            }
                          >
                            <Plus className="size-3" />
                          </button>
                        </div>

                        <div className="flex items-center gap-2">
                          {editingNoteId === line.lineId ? (
                            <div className="flex items-center gap-1">
                              <input
                                type="text"
                                value={noteText}
                                onChange={(e) => setNoteText(e.target.value)}
                                placeholder={lang === "ar" ? "ملاحظة خاصة…" : "Add note…"}
                                className="h-7 w-28 rounded-md border border-border bg-background px-2 text-[11px]"
                                autoFocus
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveNote(line.lineId)}
                                className="tap rounded-md bg-accent px-2 py-1 text-[10px] font-bold text-accent-foreground"
                              >
                                {lang === "ar" ? "حفظ" : "OK"}
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingNoteId(line.lineId);
                                setNoteText(line.notes || "");
                              }}
                              className="tap flex items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground"
                            >
                              <MessageSquare className="size-3" />
                              {line.notes
                                ? lang === "ar"
                                  ? "تعديل"
                                  : "Edit"
                                : lang === "ar"
                                  ? "ملاحظة"
                                  : "Note"}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => cart.removeLine(line.lineId)}
                            className="tap flex size-6 items-center justify-center rounded-full text-destructive/80 hover:bg-destructive/10 hover:text-destructive"
                            aria-label={t("remove")}
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    </li>
                  ))}
                </ul>

                {/* Upsell Carousel ("Complete your meal") */}
                {upsellItems.length > 0 && (
                  <div className="rounded-2xl border border-accent/20 bg-accent/5 p-3">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="flex items-center gap-1 text-xs font-black text-foreground">
                        <Sparkles className="size-3.5 text-accent" />
                        {lang === "ar" ? "أكمل وجبتك" : "Complete your meal"}
                      </h3>
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      {upsellItems.map((item) => (
                        <div
                          key={item.id}
                          className="glass-card flex flex-col justify-between rounded-xl p-2 text-center"
                        >
                          {item.image_url ? (
                            <img
                              src={item.image_url}
                              alt={pick(item, "name")}
                              className="size-12 mx-auto rounded-lg object-cover ring-1 ring-border/50"
                            />
                          ) : null}
                          <span className="mt-1 truncate text-[11px] font-bold">
                            {pick(item, "name")}
                          </span>
                          <span className="num text-[10px] font-extrabold text-accent">
                            {formatPrice(item.base_price, lang)}
                          </span>
                          <button
                            type="button"
                            onClick={() => openItem(item)}
                            className="tap mt-1.5 flex h-6 w-full items-center justify-center rounded-md bg-accent text-[10px] font-black text-accent-foreground shadow-xs hover:scale-105"
                          >
                            + {lang === "ar" ? "أضف" : "Add"}
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Promo Code Input */}
                <div className="glass-card rounded-2xl p-3">
                  <div className="flex gap-2">
                    <input
                      value={promoCode}
                      onChange={(e) => {
                        setPromoCode(e.target.value);
                        setPromoError(null);
                      }}
                      placeholder={t("promoPlaceholder")}
                      className="min-w-0 flex-1 rounded-full border border-border bg-background/60 px-3.5 py-1.5 text-xs uppercase outline-none focus:ring-2 focus:ring-accent/40"
                    />
                    <button
                      type="button"
                      disabled={isValidatingPromo || !promoCode.trim()}
                      onClick={handleApplyPromo}
                      className="tap rounded-full bg-accent px-4 py-1.5 text-xs font-black text-accent-foreground disabled:opacity-50"
                    >
                      {isValidatingPromo ? "…" : t("apply")}
                    </button>
                  </div>
                  {cart.promo ? (
                    <div className="mt-2 flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <span>✓ {t("promoApplied", { code: cart.promo })}</span>
                      <button
                        type="button"
                        onClick={cart.clearPromo}
                        className="text-muted-foreground hover:text-foreground text-[10px] underline"
                      >
                        {lang === "ar" ? "إلغاء" : "Remove"}
                      </button>
                    </div>
                  ) : null}
                  {promoError ? (
                    <p className="mt-1 text-[11px] text-destructive font-semibold">{promoError}</p>
                  ) : null}
                </div>
              </div>
            )}

            {/* Drawer Footer & Checkout CTA */}
            {cart.lines.length > 0 && (
              <div className="border-t border-border/70 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-3 bg-background/50">
                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between text-muted-foreground">
                    <span>{t("subtotal")}</span>
                    <span className="num">{formatPrice(cart.subtotal, lang)}</span>
                  </div>
                  {cart.discount > 0 ? (
                    <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
                      <span>{t("discount")}</span>
                      <span className="num">- {formatPrice(cart.discount, lang)}</span>
                    </div>
                  ) : null}
                  <div className="flex justify-between text-muted-foreground">
                    <span>{t("deliveryFee")}</span>
                    <span className="num">
                      {cart.isFreeDelivery || cart.orderType !== "delivery" ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          {lang === "ar" ? "مجاني" : "FREE"}
                        </span>
                      ) : (
                        formatPrice(cart.deliveryFee, lang)
                      )}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-border/60 pt-2 text-base font-black text-foreground">
                    <span>{t("total")}</span>
                    <span className="num text-accent">{formatPrice(cart.total, lang)}</span>
                  </div>
                </div>

                <div className="flex flex-col gap-2">
                  <Link
                    to="/$branchSlug/checkout"
                    params={{ branchSlug }}
                    onClick={() => setCartDrawerOpen(false)}
                    className="tap flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3 text-sm font-black text-accent-foreground shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98]"
                  >
                    <span>{t("checkout")}</span>
                    <ChevronRight className={cn("size-4", dir === "rtl" && "rotate-180")} />
                  </Link>

                  <Link
                    to="/$branchSlug/cart"
                    params={{ branchSlug }}
                    onClick={() => setCartDrawerOpen(false)}
                    className="tap text-center text-xs font-bold text-muted-foreground hover:text-foreground py-1"
                  >
                    {lang === "ar" ? "عرض صفحة السلة الكاملة" : "View full cart page"}
                  </Link>
                </div>
              </div>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
