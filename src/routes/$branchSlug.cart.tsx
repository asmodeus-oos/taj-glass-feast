import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AnimatePresence, motion } from "framer-motion";
import {
  MessageSquare,
  Minus,
  Pencil,
  Plus,
  ShoppingBag,
  Sparkles,
  Trash2,
  Truck,
  Undo2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { useStorefront } from "@/components/storefront";
import { useI18n } from "@/i18n";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { branchQuery, flattenItems, menuQuery } from "@/lib/menu";
import { validateCoupon } from "@/lib/orders.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/$branchSlug/cart")({
  head: ({ params }) => {
    const isRasElBar = params.branchSlug === "ras-el-bar";
    const branchName = isRasElBar ? "Ras El Bar" : "New Damietta";
    const branchNameAr = isRasElBar ? "رأس البر" : "دمياط الجديدة";
    const title = `Your Cart — Taj Mahal ${branchName} | سلة طلبات تاج محل ${branchNameAr}`;
    const description = `Review dishes, apply promo codes, and proceed to checkout at Taj Mahal ${branchName}. Fresh charcoal grills, pizza and shawarma.`;

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        {
          property: "og:url",
          content: `https://taj-glass-feast.lovable.app/${params.branchSlug}/cart`,
        },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: CartPage,
});

function CartPage() {
  const { branchSlug } = Route.useParams();
  const { t, pick, lang } = useI18n();
  const { openEdit, openItem } = useStorefront();
  const cart = useCart();
  const branch = useQuery(branchQuery(branchSlug));
  const menu = useQuery(menuQuery(branch.data?.id));
  const validatePromoFn = useServerFn(validateCoupon);

  const [code, setCode] = useState("");
  const [isValidating, setIsValidating] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [noteText, setNoteText] = useState("");

  const itemById = (id: string) => flattenItems(menu.data).find(({ item }) => item.id === id)?.item;

  // Upsell recommendations
  const upsellItems = useMemo(() => {
    if (!menu.data) return [];
    const flat = flattenItems(menu.data);
    const inCartIds = new Set(cart.lines.map((l) => l.itemId));
    const candidates = flat
      .filter(({ item }) => !inCartIds.has(item.id) && item.is_available)
      .map(({ item }) => item);

    const drinksAndSides = candidates.filter(
      (i) =>
        i.name_en.toLowerCase().includes("juice") ||
        i.name_en.toLowerCase().includes("naan") ||
        i.name_en.toLowerCase().includes("samosa") ||
        i.name_ar.includes("عصير") ||
        i.name_ar.includes("نان") ||
        i.name_ar.includes("سمبوسة"),
    );

    return (drinksAndSides.length > 0 ? drinksAndSides : candidates).slice(0, 3);
  }, [menu.data, cart.lines]);

  const handleApplyPromo = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) return;
    setIsValidating(true);
    setPromoError(null);
    try {
      const res = await validatePromoFn({ data: { code: trimmed, subtotal: cart.subtotal } });
      if (res.valid) {
        cart.applyPromo(res.code || trimmed, res.discount);
        toast.success(t("promoApplied", { code: res.code || trimmed }));
        setCode("");
      } else {
        setPromoError(res.message || t("promoInvalid"));
        toast.error(res.message || t("promoInvalid"));
      }
    } catch {
      const fallbackOk = cart.applyPromo(trimmed);
      if (fallbackOk) {
        toast.success(t("promoApplied", { code: trimmed }));
        setCode("");
      } else {
        setPromoError(t("promoInvalid"));
        toast.error(t("promoInvalid"));
      }
    } finally {
      setIsValidating(false);
    }
  };

  const saveNote = (lineId: string) => {
    cart.updateLine(lineId, { notes: noteText });
    setEditingNoteId(null);
    setNoteText("");
  };

  if (cart.lines.length === 0) {
    return (
      <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
        <div className="glass flex size-20 items-center justify-center rounded-full">
          <ShoppingBag className="size-8 text-accent" />
        </div>
        <h1 className="text-2xl font-black">{t("emptyCartTitle")}</h1>
        <p className="text-muted-foreground">{t("emptyCartBody")}</p>
        <Link
          to="/$branchSlug"
          params={{ branchSlug }}
          className="tap mt-3 flex items-center rounded-full bg-accent px-6 py-3 font-extrabold text-accent-foreground shadow-md transition-all hover:scale-105 active:scale-95"
        >
          {t("browseMenu")}
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">{t("cart")}</h1>
        <span className="text-xs font-bold text-muted-foreground">
          {cart.count} {cart.count === 1 ? t("items").slice(0, -1) : t("items")}
        </span>
      </div>

      {/* Free Delivery Bar */}
      <div className="glass-card rounded-2xl p-4 shadow-sm">
        <div className="flex items-center justify-between text-xs font-bold mb-2">
          <span className="flex items-center gap-1.5 text-foreground">
            <Truck className="size-4 text-accent" />
            {cart.isFreeDelivery
              ? lang === "ar"
                ? "مبروك! حصلت على توصيل مجاني"
                : "You unlocked Free Delivery!"
              : lang === "ar"
                ? `أضف ${formatPrice(cart.freeDeliveryRemaining, lang)} للحصول على توصيل مجاني`
                : `Add ${formatPrice(cart.freeDeliveryRemaining, lang)} more for Free Delivery`}
          </span>
          <span className="num font-extrabold text-accent">{cart.freeDeliveryProgress}%</span>
        </div>
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-border/60">
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: `${cart.freeDeliveryProgress}%` }}
            transition={{ duration: 0.5, ease: "easeOut" }}
            className={cn(
              "h-full rounded-full transition-all",
              cart.isFreeDelivery
                ? "bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.5)]"
                : "bg-linear-to-r from-accent to-accent-secondary",
            )}
          />
        </div>
      </div>

      {/* Undo Banner */}
      <AnimatePresence>
        {cart.lastRemovedLine && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="flex items-center justify-between rounded-xl bg-accent-secondary/15 px-4 py-2.5 text-xs font-bold text-foreground border border-accent-secondary/30"
          >
            <span>{lang === "ar" ? "تم حذف الوجبة من سلتك" : "Item removed from your cart"}</span>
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

      {/* Items List */}
      <div>
        <h2 className="text-xs font-black uppercase tracking-wider text-muted-foreground mb-3">
          {lang === "ar" ? "الوجبات المحددة" : "Selected dishes"}
        </h2>
        <ul className="space-y-3.5">
          {cart.lines.map((line) => (
            <li
              key={line.lineId}
              className="glass-card flex gap-3.5 overflow-hidden rounded-2xl p-4 shadow-sm"
            >
              {line.image_url ? (
                <img
                  src={line.image_url}
                  alt={pick(line, "name")}
                  width={96}
                  height={96}
                  loading="lazy"
                  className="size-20 shrink-0 rounded-xl object-cover ring-1 ring-border"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-bold text-base leading-tight">{pick(line, "name")}</h3>
                  <span className="num shrink-0 font-extrabold text-accent">
                    {formatPrice(line.unitPrice * line.quantity, lang)}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {[
                    lang === "ar" ? line.variantLabelAr : line.variantLabelEn,
                    ...(lang === "ar" ? line.optionLabelsAr : line.optionLabelsEn),
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
                {line.notes ? (
                  <p className="mt-1 text-xs italic text-muted-foreground bg-muted/40 rounded-sm px-2 py-0.5 w-fit">
                    {line.notes}
                  </p>
                ) : null}

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1.5 rounded-full border border-border bg-background/50 px-2 py-0.5">
                    <button
                      type="button"
                      aria-label="-"
                      className="tap flex size-7 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                      onClick={() =>
                        line.quantity > 1
                          ? cart.updateLine(line.lineId, { quantity: line.quantity - 1 })
                          : cart.removeLine(line.lineId)
                      }
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="num w-7 text-center font-bold text-sm">{line.quantity}</span>
                    <button
                      type="button"
                      aria-label="+"
                      className="tap flex size-7 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                      onClick={() => cart.updateLine(line.lineId, { quantity: line.quantity + 1 })}
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>

                  {editingNoteId === line.lineId ? (
                    <div className="flex items-center gap-1">
                      <input
                        type="text"
                        value={noteText}
                        onChange={(e) => setNoteText(e.target.value)}
                        placeholder={lang === "ar" ? "ملاحظات التحضير…" : "Cooking notes…"}
                        className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => saveNote(line.lineId)}
                        className="tap rounded-lg bg-accent px-3 py-1.5 text-xs font-bold text-accent-foreground"
                      >
                        {lang === "ar" ? "حفظ" : "Save"}
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingNoteId(line.lineId);
                        setNoteText(line.notes || "");
                      }}
                      className="tap flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <MessageSquare className="size-3.5" />
                      {line.notes
                        ? lang === "ar"
                          ? "تعديل الملاحظة"
                          : "Edit note"
                        : lang === "ar"
                          ? "إضافة ملاحظة"
                          : "Add note"}
                    </button>
                  )}

                  <button
                    type="button"
                    className="tap flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors"
                    onClick={() => {
                      const item = itemById(line.itemId);
                      if (item) openEdit(item, line);
                    }}
                  >
                    <Pencil className="size-3.5" /> {t("edit")}
                  </button>

                  <button
                    type="button"
                    className="tap flex items-center gap-1 text-xs font-semibold text-destructive/90 hover:text-destructive transition-colors ms-auto"
                    onClick={() => cart.removeLine(line.lineId)}
                  >
                    <Trash2 className="size-3.5" /> {t("remove")}
                  </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>

      {/* Upsell Carousel */}
      {upsellItems.length > 0 && (
        <section
          className="rounded-3xl border border-accent/20 bg-accent/5 p-4"
          aria-labelledby="upsell-heading"
        >
          <div className="flex items-center gap-1.5 mb-3">
            <Sparkles className="size-4 text-accent" />
            <h2 id="upsell-heading" className="text-sm font-black text-foreground">
              {lang === "ar" ? "أكمل وجبتك بأشهى الإضافات" : "Complete your meal with tasty extras"}
            </h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {upsellItems.map((item) => (
              <div
                key={item.id}
                className="glass-card flex sm:flex-col items-center sm:items-stretch justify-between rounded-2xl p-3 text-center gap-2"
              >
                {item.image_url ? (
                  <img
                    src={item.image_url}
                    alt={pick(item, "name")}
                    className="size-14 sm:size-20 mx-auto rounded-xl object-cover ring-1 ring-border/50"
                  />
                ) : null}
                <div className="flex-1 sm:flex-none text-start sm:text-center">
                  <h3 className="truncate text-xs font-bold">{pick(item, "name")}</h3>
                  <p className="num text-xs font-extrabold text-accent mt-0.5">
                    {formatPrice(item.base_price, lang)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openItem(item)}
                  className="tap rounded-full bg-accent px-4 py-1.5 text-xs font-black text-accent-foreground shadow-xs hover:scale-105 active:scale-95"
                >
                  + {lang === "ar" ? "إضافة" : "Add"}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Promo */}
      <div className="glass-card rounded-2xl p-4 shadow-sm">
        <label htmlFor="promo" className="text-sm font-bold">
          {t("promoCode")}
        </label>
        <div className="mt-2.5 flex gap-2">
          <input
            id="promo"
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setPromoError(null);
            }}
            placeholder={t("promoPlaceholder")}
            className="min-w-0 flex-1 rounded-full border border-border bg-background/60 px-4 py-2.5 text-sm uppercase outline-none focus:ring-2 focus:ring-accent/40"
          />
          <button
            type="button"
            disabled={isValidating || !code.trim()}
            onClick={handleApplyPromo}
            className="tap rounded-full bg-accent px-5 text-xs sm:text-sm font-extrabold text-accent-foreground shadow-sm transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
          >
            {isValidating ? "…" : t("apply")}
          </button>
        </div>
        {cart.promo ? (
          <div className="mt-2 flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400">
            <span>✓ {t("promoApplied", { code: cart.promo })}</span>
            <button
              type="button"
              onClick={cart.clearPromo}
              className="text-muted-foreground hover:text-foreground text-[11px] underline"
            >
              {lang === "ar" ? "إلغاء الكود" : "Remove promo"}
            </button>
          </div>
        ) : null}
        {promoError ? (
          <p className="mt-1.5 text-xs text-destructive font-semibold">{promoError}</p>
        ) : null}
      </div>

      {/* Summary */}
      <div className="glass-2 specular-glow space-y-3 p-5 rounded-3xl shadow-xl">
        <Row label={t("subtotal")} value={formatPrice(cart.subtotal, lang)} />
        {cart.discount > 0 ? (
          <Row label={t("discount")} value={`- ${formatPrice(cart.discount, lang)}`} isGreen />
        ) : null}
        <Row
          label={t("deliveryFee")}
          value={
            cart.isFreeDelivery || cart.orderType !== "delivery"
              ? lang === "ar"
                ? "مجاني"
                : "FREE"
              : formatPrice(cart.deliveryFee, lang)
          }
          isGreen={cart.isFreeDelivery}
        />
        <div className="flex justify-between border-t border-border/70 pt-2.5 text-lg font-black text-foreground">
          <span>{t("total")}</span>
          <span className="num text-accent">{formatPrice(cart.total, lang)}</span>
        </div>
        <Link
          to="/$branchSlug/checkout"
          params={{ branchSlug }}
          className="tap mt-3 flex w-full items-center justify-center rounded-full bg-accent py-3.5 font-black text-accent-foreground shadow-md transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
        >
          {t("checkout")}
        </Link>
      </div>
    </main>
  );
}

function Row({ label, value, isGreen }: { label: string; value: string; isGreen?: boolean }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className={cn("num", isGreen && "text-emerald-600 dark:text-emerald-400 font-bold")}>
        {value}
      </span>
    </div>
  );
}
