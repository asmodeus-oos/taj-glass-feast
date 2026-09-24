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

      <ul className="space-y-3">
        {cart.lines.map((line) => (
          <li key={line.lineId} className="solid-card flex gap-3 overflow-hidden rounded-md p-3">
            {line.image_url ? (
              <img
                src={line.image_url}
                alt=""
                width={96}
                height={96}
                loading="lazy"
                className="size-20 shrink-0 rounded-sm object-cover"
              />
            ) : null}
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold">{pick(line, "name")}</h3>
                <span className="num shrink-0 font-bold text-accent">
                  {formatPrice(line.unitPrice * line.quantity, lang)}
                </span>
              </div>
              <p className="text-xs text-muted-foreground">
                {[
                  lang === "ar" ? line.variantLabelAr : line.variantLabelEn,
                  ...(lang === "ar" ? line.optionLabelsAr : line.optionLabelsEn),
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
              {line.notes ? <p className="mt-1 text-xs italic text-muted-foreground">{line.notes}</p> : null}
              <div className="mt-2 flex items-center gap-3">
                <div className="flex items-center gap-1 rounded-sm border border-border">
                  <button
                    type="button"
                    aria-label="-"
                    className="tap"
                    onClick={() =>
                      line.quantity > 1
                        ? cart.updateLine(line.lineId, { quantity: line.quantity - 1 })
                        : cart.removeLine(line.lineId)
                    }
                  >
                    −
                  </button>
                  <span className="num w-8 text-center font-bold">{line.quantity}</span>
                  <button
                    type="button"
                    aria-label="+"
                    className="tap"
                    onClick={() => cart.updateLine(line.lineId, { quantity: line.quantity + 1 })}
                  >
                    +
                  </button>
                </div>
                <button
                  type="button"
                  className="tap flex items-center gap-1 text-sm text-muted-foreground"
                  onClick={() => {
                    const item = itemById(line.itemId);
                    if (item) openEdit(item, line);
                  }}
                >
                  <Pencil className="size-4" /> {t("edit")}
                </button>
                <button
                  type="button"
                  className="tap flex items-center gap-1 text-sm text-destructive"
                  onClick={() => cart.removeLine(line.lineId)}
                >
                  <Trash2 className="size-4" /> {t("remove")}
                </button>
              </div>
            </div>
          </li>
        ))}
      </ul>

      {/* Promo */}
      <div className="solid-card rounded-md p-3">
        <label htmlFor="promo" className="text-sm font-semibold">
          {t("promoCode")}
        </label>
        <div className="mt-2 flex gap-2">
          <input
            id="promo"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder={t("promoPlaceholder")}
            className="min-w-0 flex-1 rounded-sm border border-border bg-background px-3 py-2 text-sm"
          />
          <button
            type="button"
            onClick={() => {
              const ok = cart.applyPromo(code);
              if (ok) toast.success(t("promoApplied", { code: code.trim().toUpperCase() }));
              else toast.error(t("promoInvalid"));
            }}
            className="tap rounded-sm bg-primary px-4 text-sm font-bold text-primary-foreground"
          >
            {t("apply")}
          </button>
        </div>
        {cart.promo ? (
          <p className="mt-2 text-sm text-success">{t("promoApplied", { code: cart.promo })}</p>
        ) : null}
      </div>

      {/* Summary */}
      <div className="glass space-y-2 p-4">
        <Row label={t("subtotal")} value={formatPrice(cart.subtotal, lang)} />
        {cart.discount > 0 ? (
          <Row label={t("discount")} value={`- ${formatPrice(cart.discount, lang)}`} />
        ) : null}
        {cart.deliveryFee > 0 ? (
          <Row label={t("deliveryFee")} value={formatPrice(cart.deliveryFee, lang)} />
        ) : null}
        <div className="flex justify-between border-t border-border pt-2 text-lg font-bold">
          <span>{t("total")}</span>
          <span className="num text-accent">{formatPrice(cart.total, lang)}</span>
        </div>
        <button
          type="button"
          onClick={() => {
            toast.success(t("orderPlaced"));
            cart.clear();
            cart.clearPromo();
          }}
          className="tap mt-2 flex w-full items-center justify-center rounded-sm bg-accent font-bold text-accent-foreground transition-transform duration-200 active:scale-[0.98]"
        >
          {t("checkout")}
        </button>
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
