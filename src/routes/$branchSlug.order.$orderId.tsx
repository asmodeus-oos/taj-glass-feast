import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { motion } from "framer-motion";
import { Check, Clock, MapPin } from "lucide-react";

import { useI18n } from "@/i18n";
import { formatPrice } from "@/lib/format";
import { getOrder } from "@/lib/orders.functions";

export const Route = createFileRoute("/$branchSlug/order/$orderId")({
  head: () => ({
    meta: [
      { title: "Order confirmed — Taj Mahal New Damietta" },
      { name: "description", content: "Your Taj Mahal order has been received." },
      { property: "og:title", content: "Order confirmed — Taj Mahal New Damietta" },
      { property: "og:description", content: "Your Taj Mahal order has been received." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderPage,
});

function OrderPage() {
  const { branchSlug, orderId } = Route.useParams();
  const { t, pick, lang } = useI18n();
  const fetchOrder = useServerFn(getOrder);
  const token = typeof window !== "undefined" ? localStorage.getItem(`taj_order_${orderId}`) || undefined : undefined;
  const order = useQuery({
    queryKey: ["order", orderId, token],
    queryFn: () => fetchOrder({ data: { id: orderId, token } }),
  });

  if (order.isLoading) {
    return (
      <main className="mx-auto max-w-lg space-y-4 p-4 py-12">
        <div className="mx-auto size-20 animate-pulse rounded-full bg-muted" />
        <div className="h-40 animate-pulse rounded-md bg-muted" />
      </main>
    );
  }
  const o = order.data;
  if (!o) {
    return (
      <main className="mx-auto max-w-md p-4 py-24 text-center">
        <h1>{t("orderNotFound")}</h1>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-lg space-y-5 p-4 py-10 text-center">
      <motion.div
        initial={{ scale: 0.5, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ type: "spring", stiffness: 260, damping: 18 }}
        className="mx-auto flex size-20 items-center justify-center rounded-full bg-success text-accent-foreground"
      >
        <Check className="size-10" strokeWidth={3} />
      </motion.div>
      <div>
        <h1>{t("confirmedTitle")}</h1>
        <p className="mt-2 text-muted-foreground">{t("confirmedBody")}</p>
      </div>

      <div className="glass grid grid-cols-2 gap-3 p-4 text-start">
        <div>
          <p className="text-xs text-muted-foreground">{t("orderNo")}</p>
          <p className="num text-2xl font-extrabold text-accent">#{o.order_number}</p>
        </div>
        <div>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock className="size-3.5" /> {t("eta")}
          </p>
          <p className="font-bold">{o.order_type === "delivery" ? t("etaDelivery") : t("etaPickup")}</p>
        </div>
        <div className="col-span-2 border-t border-border pt-3">
          <p className="text-xs text-muted-foreground">{t(o.order_type as "delivery")}</p>
          {o.order_type === "delivery" ? (
            <p className="mt-1 flex gap-1.5 text-sm">
              <MapPin className="mt-0.5 size-4 shrink-0 text-accent" />
              {t("deliverTo")}: {o.area} — {o.address}
            </p>
          ) : null}
        </div>
      </div>

      <div className="solid-card space-y-2 rounded-md p-4 text-start text-sm">
        {o.order_items.map((li: any) => (
          <div key={li.id} className="flex justify-between gap-2">
            <span className="min-w-0">
              <span className="num">{li.quantity}×</span> {pick(li, "name")}
              {(lang === "ar" ? li.variant_ar : li.variant_en) ? (
                <span className="text-muted-foreground"> · {lang === "ar" ? li.variant_ar : li.variant_en}</span>
              ) : null}
            </span>
            <span className="num shrink-0">{formatPrice(li.unit_price * li.quantity, lang)}</span>
          </div>
        ))}
        <div className="space-y-1 border-t border-border pt-2">
          <Row label={t("subtotal")} value={formatPrice(o.subtotal, lang)} />
          {o.discount > 0 ? <Row label={t("discount")} value={`- ${formatPrice(o.discount, lang)}`} /> : null}
          {o.delivery_fee > 0 ? <Row label={t("deliveryFee")} value={formatPrice(o.delivery_fee, lang)} /> : null}
        </div>
        <div className="flex justify-between border-t border-border pt-2 text-base font-bold">
          <span>{t("total")}</span>
          <span className="num text-accent">{formatPrice(o.total, lang)}</span>
        </div>
      </div>

      <Link
        to="/$branchSlug"
        params={{ branchSlug }}
        className="tap inline-flex items-center rounded-full bg-accent px-6 font-bold text-accent-foreground"
      >
        {t("backToMenu")}
      </Link>
    </main>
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
