import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { Pencil, ShoppingBag, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useStorefront } from "@/components/storefront";
import { useI18n } from "@/i18n";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { branchQuery, flattenItems, menuQuery } from "@/lib/menu";

export const Route = createFileRoute("/$branchSlug/cart")({
  head: () => ({
    meta: [
      { title: "Your cart — Taj Mahal New Damietta" },
      { name: "description", content: "Review your order, apply a promo code and check out." },
      { property: "og:title", content: "Your cart — Taj Mahal New Damietta" },
      { property: "og:description", content: "Review your order, apply a promo code and check out." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const { branchSlug } = Route.useParams();
  const { t, pick, lang } = useI18n();
  const { openEdit } = useStorefront();
  const cart = useCart();
  const branch = useQuery(branchQuery(branchSlug));
  const menu = useQuery(menuQuery(branch.data?.id));
  const [code, setCode] = useState("");

  const itemById = (id: string) => flattenItems(menu.data).find(({ item }) => item.id === id)?.item;

  if (cart.lines.length === 0) {
    return (
      <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
        <div className="glass flex size-20 items-center justify-center rounded-full">
          <ShoppingBag className="size-8 text-accent" />
        </div>
        <h1>{t("emptyCartTitle")}</h1>
        <p className="text-muted-foreground">{t("emptyCartBody")}</p>
        <Link
          to="/$branchSlug"
          params={{ branchSlug }}
          className="tap flex items-center rounded-sm bg-accent px-5 font-bold text-accent-foreground"
        >
          {t("browseMenu")}
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl space-y-4 p-4">
      <h1>{t("cart")}</h1>

      <ul className="space-y-3.5">
        {cart.lines.map((line) => (
          <li key={line.lineId} className="glass-card flex gap-3.5 overflow-hidden rounded-2xl p-4 shadow-sm">
            {line.image_url ? (
              <img
                src={line.image_url}
                alt=""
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
              {line.notes ? <p className="mt-1 text-xs italic text-muted-foreground">{line.notes}</p> : null}
              <div className="mt-3 flex items-center gap-3">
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
                    −
                  </button>
                  <span className="num w-7 text-center font-bold text-sm">{line.quantity}</span>
                  <button
                    type="button"
                    aria-label="+"
                    className="tap flex size-7 items-center justify-center rounded-full hover:bg-black/5 dark:hover:bg-white/10"
                    onClick={() => cart.updateLine(line.lineId, { quantity: line.quantity + 1 })}
                  >
                    +
                  </button>
                </div>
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
                  className="tap flex items-center gap-1 text-xs font-semibold text-destructive/90 hover:text-destructive transition-colors"
                  onClick={() => cart.removeLine(line.lineId)}
                >
                  <Trash2 className="size-3.5" /> {t("remove")}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* Promo */}
      <div className="glass-card rounded-2xl p-4 shadow-sm">
        <label htmlFor="promo" className="text-sm font-bold">
          {t("promoCode")}
        </label>
        <div className="mt-2.5 flex gap-2">
          <input
            id="promo"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={t("promoPlaceholder")}
            className="min-w-0 flex-1 rounded-full border border-border bg-background/60 px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-accent/40"
          />
          <button
            type="button"
            onClick={() => {
              const ok = cart.applyPromo(code);
              if (ok) toast.success(t("promoApplied", { code: code.trim().toUpperCase() }));
              else toast.error(t("promoInvalid"));
            }}
            className="tap rounded-full bg-accent px-5 text-xs sm:text-sm font-extrabold text-accent-foreground shadow-sm transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
          >
            {t("apply")}
          </button>
        </div>
        {cart.promo ? (
          <p className="mt-2 text-xs font-bold text-success">{t("promoApplied", { code: cart.promo })}</p>
        ) : null}
      </div>

      {/* Summary */}
      <div className="glass-2 specular-glow space-y-3 p-5 rounded-3xl shadow-xl">
        <Row label={t("subtotal")} value={formatPrice(cart.subtotal, lang)} />
        {cart.discount > 0 ? (
          <Row label={t("discount")} value={`- ${formatPrice(cart.discount, lang)}`} />
        ) : null}
        {cart.deliveryFee > 0 ? (
          <Row label={t("deliveryFee")} value={formatPrice(cart.deliveryFee, lang)} />
        ) : null}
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

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="num">{value}</span>
    </div>
  );
}
