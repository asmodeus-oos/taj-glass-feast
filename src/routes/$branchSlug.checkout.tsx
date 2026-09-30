import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Banknote, Bike, ShoppingBag, Store } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { useI18n } from "@/i18n";
import { useCart, type OrderType } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { branchQuery } from "@/lib/menu";
import { placeOrder } from "@/lib/orders.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/$branchSlug/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Taj Mahal New Damietta" },
      { name: "description", content: "Enter your delivery details and place your Taj Mahal order." },
      { property: "og:title", content: "Checkout — Taj Mahal New Damietta" },
      { property: "og:description", content: "Enter your delivery details and place your Taj Mahal order." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CheckoutPage,
});

const AREAS = [
  ["الحي الأول", "District 1"],
  ["الحي الثاني", "District 2"],
  ["الحي الثالث", "District 3"],
  ["الحي الرابع", "District 4"],
  ["الحي الخامس", "District 5"],
  ["الحي السادس", "District 6"],
  ["المنطقة المركزية", "Central Area"],
  ["منطقة الشاليهات", "Chalets Area"],
  ["الجامعة", "University Area"],
] as const;

const TYPES: { type: OrderType; icon: typeof Bike }[] = [
  { type: "delivery", icon: Bike },
  { type: "pickup", icon: ShoppingBag },
  { type: "dinein", icon: Store },
];

function CheckoutPage() {
  const { branchSlug } = Route.useParams();
  const { t, pick, lang } = useI18n();
  const cart = useCart();
  const navigate = useNavigate();
  const submitOrder = useServerFn(placeOrder);
  const branch = useQuery(branchQuery(branchSlug));
  const [form, setForm] = useState({ name: "", phone: "", area: "", address: "", notes: "", honeypot: "" });
  const [errors, setErrors] = useState<Partial<Record<"name" | "phone" | "area" | "address", string>>>({});
  const [submitting, setSubmitting] = useState(false);
  const isDelivery = cart.orderType === "delivery";

  if (cart.lines.length === 0) {
    return (
      <main className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center">
        <h1>{t("emptyCartTitle")}</h1>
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

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = form.phone.trim().replace(/[\s-]/g, "");
    const isEgyptianPhone = /^(?:\+?20|0)?1[0125][0-9]{8}$/.test(cleanPhone);
    const isGeneralPhone = /^\+?[0-9]{9,15}$/.test(cleanPhone);

    const errs: Partial<Record<"name" | "phone" | "area" | "address", string>> = {};
    if (form.name.trim().length < 2) errs.name = t("errName");
    if (!isEgyptianPhone && !isGeneralPhone) errs.phone = t("errPhone");
    if (isDelivery && !form.area) errs.area = t("errArea");
    if (isDelivery && form.address.trim().length < 5) errs.address = t("errAddress");
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSubmitting(true);
    try {
      const { id, accessToken } = await submitOrder({
        data: {
          branchSlug,
          orderType: cart.orderType,
          name: form.name,
          phone: form.phone,
          area: form.area,
          address: form.address,
          notes: form.notes,
          promo: cart.promo,
          honeypot: form.honeypot,
          lines: cart.lines.map((l) => ({
            itemId: l.itemId,
            variantId: l.variantId,
            optionIds: l.optionIds,
            quantity: l.quantity,
            notes: l.notes,
          })),
        },
      });
      if (typeof window !== "undefined" && accessToken) {
        localStorage.setItem(`taj_order_${id}`, accessToken);
      }
      cart.clear();
      cart.clearPromo();
      navigate({ to: "/$branchSlug/order/$orderId", params: { branchSlug, orderId: id } });
    } catch {
      toast.error(t("orderFailed"));
      setSubmitting(false);
    }
  };

  const input =
    "w-full rounded-sm border border-border bg-background px-3 py-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <main className="mx-auto max-w-5xl p-4">
      <h1 className="mb-4">{t("checkoutTitle")}</h1>
      <form onSubmit={submit} className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start" noValidate>
        <div className="space-y-4">
          <section className="solid-card rounded-md p-4">
            <h2 className="mb-3 text-base font-bold">{t("howToReceive")}</h2>
            <div className="grid grid-cols-3 gap-2">
              {TYPES.map(({ type, icon: Icon }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => cart.setOrderType(type)}
                  aria-pressed={cart.orderType === type}
                  className={cn(
                    "tap flex flex-col items-center justify-center gap-1 rounded-md border p-3 text-sm font-semibold transition-colors duration-200",
                    cart.orderType === type
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border bg-background text-muted-foreground",
                  )}
                >
                  <Icon className="size-5" />
                  {t(type)}
                </button>
              ))}
            </div>
          </section>

          <section className="solid-card space-y-3 rounded-md p-4">
            <h2 className="text-base font-bold">{t("yourDetails")}</h2>
            {/* Bot Honeypot field (hidden from legitimate users) */}
            <div className="hidden" aria-hidden="true">
              <input
                type="text"
                name="website_url"
                tabIndex={-1}
                autoComplete="off"
                value={form.honeypot}
                onChange={set("honeypot")}
              />
            </div>
            <Field label={t("fullName")} error={errors.name} id="name">
              <input id="name" autoComplete="name" value={form.name} onChange={set("name")} className={input} />
            </Field>
            <Field label={t("phone")} error={errors.phone} id="phone">
              <input
                id="phone"
                type="tel"
                dir="ltr"
                inputMode="tel"
                autoComplete="tel"
                placeholder="01xxxxxxxxx"
                value={form.phone}
                onChange={set("phone")}
                className={cn(input, "num text-start")}
              />
            </Field>
            {isDelivery ? (
              <>
                <Field label={t("area")} error={errors.area} id="area">
                  <select id="area" value={form.area} onChange={set("area")} className={input}>
                    <option value="">{t("chooseArea")}</option>
                    {AREAS.map(([ar, en]) => (
                      <option key={en} value={en}>
                        {lang === "ar" ? ar : en}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label={t("address")} error={errors.address} id="address">
                  <textarea
                    id="address"
                    rows={2}
                    autoComplete="street-address"
                    placeholder={t("addressPlaceholder")}
                    value={form.address}
                    onChange={set("address")}
                    className={input}
                  />
                </Field>
              </>
            ) : null}
            <Field label={t("orderNotes")} id="notes">
              <textarea
                id="notes"
                rows={2}
                placeholder={t("orderNotesPlaceholder")}
                value={form.notes}
                onChange={set("notes")}
                className={input}
              />
            </Field>
            <p className="flex items-center gap-2 rounded-sm bg-muted p-3 text-sm">
              <Banknote className="size-5 shrink-0 text-success" /> {t("paymentCash")}
            </p>
          </section>
        </div>

        <aside className="glass space-y-2 p-4 lg:sticky lg:top-[88px]">
          <h2 className="mb-2 text-base font-bold">{t("orderSummary")}</h2>
          <ul className="max-h-60 space-y-1.5 overflow-y-auto text-sm">
            {cart.lines.map((l) => (
              <li key={l.lineId} className="flex justify-between gap-2">
                <span className="min-w-0 truncate">
                  <span className="num">{l.quantity}×</span> {pick(l, "name")}
                </span>
                <span className="num shrink-0">{formatPrice(l.unitPrice * l.quantity, lang)}</span>
              </li>
            ))}
          </ul>
          <div className="space-y-1 border-t border-border pt-2 text-sm">
            <Row label={t("subtotal")} value={formatPrice(cart.subtotal, lang)} />
            {cart.discount > 0 ? <Row label={t("discount")} value={`- ${formatPrice(cart.discount, lang)}`} /> : null}
            {cart.deliveryFee > 0 ? <Row label={t("deliveryFee")} value={formatPrice(cart.deliveryFee, lang)} /> : null}
          </div>
          <div className="flex justify-between border-t border-border pt-2 text-lg font-bold">
            <span>{t("total")}</span>
            <span className="num text-accent">{formatPrice(cart.total, lang)}</span>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="tap mt-2 flex w-full items-center justify-center rounded-sm bg-accent font-bold text-accent-foreground transition-transform duration-200 active:scale-[0.98] disabled:opacity-60"
          >
            {submitting ? t("placing") : t("placeOrder")}
          </button>
          <p className="text-center text-xs text-muted-foreground">{branch.data ? pick(branch.data, "name") : ""}</p>
        </aside>
      </form>
    </main>
  );
}

function Field({ label, error, id, children }: { label: string; error?: string | undefined; id: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold">
        {label}
      </label>
      {children}
      {error ? <p className="mt-1 text-xs text-destructive">{error}</p> : null}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span className="num">{value}</span>
    </div>
  );
}
