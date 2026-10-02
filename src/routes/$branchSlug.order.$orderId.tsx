import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { motion, useReducedMotion } from "framer-motion";
import {
  Banknote,
  Bike,
  Check,
  CheckCircle2,
  ChefHat,
  Clock,
  MapPin,
  MessageCircle,
  PackageCheck,
  Share2,
  ShieldCheck,
  ShoppingBag,
  Star,
  UtensilsCrossed,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { ReviewDialog } from "@/components/ReviewDialog";
import { useI18n } from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { branchQuery } from "@/lib/menu";
import { getItemsByIds, getOrder } from "@/lib/orders.functions";
import { createInvalidateDebouncer } from "@/lib/realtime-debounce";
import { buildReorderLines } from "@/lib/reorder";
import type { Item } from "@/lib/types";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/$branchSlug/order/$orderId")({
  head: () => ({
    meta: [
      { title: "Order Tracking — Taj Mahal New Damietta" },
      { name: "description", content: "Track your Taj Mahal order in real time." },
      { property: "og:title", content: "Order Tracking — Taj Mahal New Damietta" },
      { property: "og:description", content: "Track your Taj Mahal order in real time." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: OrderTrackingPage,
});

const TIMELINE_STEPS = [
  { key: "received", icon: ShoppingBag, label_ar: "تم الاستلام", label_en: "Received" },
  { key: "confirmed", icon: CheckCircle2, label_ar: "تم التأكيد", label_en: "Confirmed" },
  { key: "preparing", icon: ChefHat, label_ar: "جاري التحضير", label_en: "Preparing" },
  { key: "out_for_delivery", icon: Bike, label_ar: "في الطريق", label_en: "Out for Delivery" },
  { key: "delivered", icon: PackageCheck, label_ar: "تم التوصيل", label_en: "Delivered" },
] as const;

function getStepIndex(status: string): number {
  switch (status.toLowerCase()) {
    case "received":
      return 0;
    case "confirmed":
      return 1;
    case "preparing":
      return 2;
    case "out_for_delivery":
    case "delivering":
      return 3;
    case "delivered":
    case "completed":
      return 4;
    default:
      return 0;
  }
}

function OrderTrackingPage() {
  const { branchSlug, orderId } = Route.useParams();
  const { t, pick, lang } = useI18n();
  const queryClient = useQueryClient();
  const fetchOrder = useServerFn(getOrder);
  const fetchItemsFn = useServerFn(getItemsByIds);
  const prefersReducedMotion = useReducedMotion();
  const cart = useCart();
  const [reordering, setReordering] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const branch = useQuery(branchQuery(branchSlug));

  const token =
    typeof window !== "undefined"
      ? localStorage.getItem(`taj_order_${orderId}`) || undefined
      : undefined;

  const orderQuery = useQuery({
    queryKey: ["order", orderId, token],
    queryFn: () => fetchOrder({ data: { id: orderId, token } }),
  });

  // Supabase Realtime Subscription for Live Status Updates
  useEffect(() => {
    if (!orderId) return;

    // A status change usually writes both `orders` and `payments`; debounce so
    // the customer sees one refetch and the tracking step still advances.
    const { trigger, flush } = createInvalidateDebouncer(
      () => queryClient.invalidateQueries({ queryKey: ["order", orderId] }),
      250,
    );

    const channel = supabase
      .channel(`order-tracking-${orderId}`)
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "orders",
          filter: `id=eq.${orderId}`,
        },
        () => {
          trigger();
        },
      )
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "payments",
          filter: `order_id=eq.${orderId}`,
        },
        () => {
          trigger();
        },
      )
      .subscribe();

    return () => {
      flush();
      supabase.removeChannel(channel);
    };
  }, [orderId, queryClient]);

  if (orderQuery.isLoading) {
    return (
      <main id="main-content" className="mx-auto max-w-xl space-y-4 p-4 py-16 text-center">
        <div className="mx-auto size-20 animate-pulse rounded-full bg-accent/20" />
        <div className="h-44 animate-pulse rounded-3xl bg-muted/40" />
        <div className="h-64 animate-pulse rounded-3xl bg-muted/40" />
      </main>
    );
  }

  const o = orderQuery.data;
  if (!o) {
    return (
      <main id="main-content" className="mx-auto max-w-md p-4 py-24 text-center">
        <h1 className="text-xl font-bold">{t("orderNotFound")}</h1>
        <Link
          to="/$branchSlug"
          params={{ branchSlug }}
          className="tap mt-4 inline-flex items-center rounded-full bg-accent px-6 py-2.5 font-bold text-accent-foreground"
        >
          {t("backToMenu")}
        </Link>
      </main>
    );
  }

  const currentStep = getStepIndex(o.status || "received");

  const handleReorder = async () => {
    const orderLines = (o.order_items ?? []) as { item_id: string | null; quantity: number }[];
    // getOrder does not select item_id; reorder by name fallback is unsafe, so we
    // only reorder when ids are present.
    const ids = [...new Set(orderLines.map((l) => l.item_id).filter(Boolean))] as string[];
    if (ids.length === 0) {
      toast.error(t("reorderEmpty"));
      return;
    }
    setReordering(true);
    try {
      const items = (await fetchItemsFn({ data: { ids } })) as unknown as Item[];
      const { lines, added } = buildReorderLines(items, orderLines);
      if (added === 0) {
        toast.error(t("reorderEmpty"));
        return;
      }
      lines.forEach((line) => cart.addLine(line));
      toast.success(t("reorderAdded", { n: added }));
    } catch {
      toast.error(t("orderFailed"));
    } finally {
      setReordering(false);
    }
  };

  const handleShare = async () => {
    const url =
      typeof window !== "undefined"
        ? `${window.location.origin}/${branchSlug}`
        : `https://taj-glass-feast.lovable.app/${branchSlug}`;
    const shareData = {
      title: "Taj Mahal",
      text: lang === "ar" ? "اطلب من مطعم تاج محل" : "Order from Taj Mahal",
      url,
    };
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share(shareData);
        return;
      }
      await navigator.clipboard.writeText(url);
      toast.success(lang === "ar" ? "تم نسخ الرابط" : "Link copied");
    } catch {
      /* user cancelled share */
    }
  };

  // Formatted Payment Method Label
  const paymentLabels: Record<string, string> = {
    cod: lang === "ar" ? "الدفع عند الاستلام كاش" : "Cash on Delivery",
    vodafone_cash: lang === "ar" ? "فودافون كاش (تحويل يدوي)" : "Vodafone Cash (Manual)",
    instapay: lang === "ar" ? "إنستاباي (تحويل فوري)" : "InstaPay (Instant)",
    orange_cash: lang === "ar" ? "أورانج كاش" : "Orange Cash",
    etisalat_cash: lang === "ar" ? "اتصالات كاش" : "Etisalat Cash",
    we_pay: lang === "ar" ? "وي باي" : "WE Pay",
    card: lang === "ar" ? "بطاقة بنكية (Paymob)" : "Credit / Debit Card",
    fawry: lang === "ar" ? "فوري باي" : "Fawry Pay",
  };
  const paymentMethodLabel = paymentLabels[o.payment_method || "cod"] || o.payment_method;

  return (
    <main id="main-content" className="mx-auto max-w-2xl space-y-5 p-4 sm:p-6 py-8">
      {/* Header Status Card */}
      <div className="glass-2 specular-glow space-y-3 rounded-3xl p-6 text-center shadow-xl">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 280, damping: 20 }}
          className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-500 shadow-md ring-1 ring-emerald-500/30"
        >
          <Check className="size-8" strokeWidth={3} />
        </motion.div>

        <div>
          <h1 className="text-2xl font-black text-foreground">
            {lang === "ar" ? "تم تسجيل طلبك بنجاح!" : "Order Confirmed!"}
          </h1>
          <p className="mt-1 text-xs text-muted-foreground">
            {lang === "ar"
              ? "شكراً لطلبك من تاج محل. يتم تحديث حالة طلبك هنا لحظة بلحظة."
              : "Thank you for choosing Taj Mahal. Your order status updates in real time."}
          </p>
        </div>

        {/* Order Number & ETA row */}
        <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl border border-border/60 bg-background/50 p-3.5 text-start">
          <div>
            <p className="text-[11px] font-bold text-muted-foreground uppercase">{t("orderNo")}</p>
            <p className="num text-xl font-black text-accent mt-0.5">#{o.order_number}</p>
          </div>
          <div>
            <p className="flex items-center gap-1 text-[11px] font-bold text-muted-foreground uppercase">
              <Clock className="size-3 text-accent" /> {t("eta")}
            </p>
            <p className="text-sm font-extrabold text-foreground mt-0.5">
              {o.order_type === "delivery" ? t("etaDelivery") : t("etaPickup")}
            </p>
          </div>
        </div>

        {/* Payment Verification Badge */}
        <div className="pt-1">
          {o.payment_status === "pending_verification" ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-amber-500/30 bg-amber-500/10 px-4 py-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
              <Clock className="size-3.5 animate-spin" />
              <span>
                {lang === "ar"
                  ? "جاري مراجعة إشعار التحويل بواسطة موظف المطعم"
                  : "Payment receipt under verification by staff"}
              </span>
            </div>
          ) : o.payment_status === "paid" ? (
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-4 py-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">
              <ShieldCheck className="size-4" />
              <span>{lang === "ar" ? "تم التحقق من الدفع بنجاح" : "Payment Verified & Paid"}</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 rounded-full border border-border bg-background/80 px-4 py-1.5 text-xs font-bold text-muted-foreground">
              <Banknote className="size-3.5 text-accent" />
              <span>{paymentMethodLabel}</span>
            </div>
          )}
        </div>
      </div>

      {/* Realtime Status Timeline */}
      <section className="glass-card rounded-3xl p-5 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-extrabold text-foreground">
            {lang === "ar" ? "مراحل تجهيز وتوصيل الطلب" : "Live Tracking Progress"}
          </h2>
          <span className="flex items-center gap-1.5 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
            <span className="size-2 rounded-full bg-emerald-500 animate-ping" />
            {lang === "ar" ? "محدث مباشر" : "Live Updates"}
          </span>
        </div>

        {/* 5-step Horizontal/Vertical Timeline */}
        <div className="relative flex justify-between items-center py-3">
          {/* Timeline connecting bar */}
          <div className="absolute top-1/2 -translate-y-1/2 inset-x-6 h-1 bg-border/60 z-0">
            <motion.div
              className="h-full bg-accent transition-all duration-500"
              style={{ width: `${(currentStep / (TIMELINE_STEPS.length - 1)) * 100}%` }}
            />
          </div>

          {TIMELINE_STEPS.map((step, idx) => {
            const isCompleted = idx <= currentStep;
            const isCurrent = idx === currentStep;
            const Icon = step.icon;

            return (
              <div key={step.key} className="relative z-10 flex flex-col items-center">
                <div
                  className={cn(
                    "flex size-10 items-center justify-center rounded-full border-2 transition-all duration-300",
                    isCurrent
                      ? "border-accent bg-accent text-accent-foreground ring-4 ring-accent/20 scale-110 shadow-md"
                      : isCompleted
                        ? "border-accent bg-accent/20 text-accent"
                        : "border-border bg-background text-muted-foreground",
                  )}
                >
                  <Icon className="size-4" />
                </div>
                <span
                  className={cn(
                    "mt-2 text-[11px] font-bold whitespace-nowrap text-center transition-colors",
                    isCurrent
                      ? "text-accent font-black"
                      : isCompleted
                        ? "text-foreground"
                        : "text-muted-foreground",
                  )}
                >
                  {lang === "ar" ? step.label_ar : step.label_en}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Driver Map ETA Card (Damietta Delivery Visualization) */}
      {o.order_type === "delivery" && (
        <section className="glass-card overflow-hidden rounded-3xl p-5 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Bike className="size-4 text-accent" />
              <h2 className="text-sm font-extrabold text-foreground">
                {lang === "ar" ? "مسار التوصيل في دمياط الجديدة" : "Delivery in New Damietta"}
              </h2>
            </div>
            <span className="num text-xs font-black text-accent">
              {currentStep >= 3 ? (lang === "ar" ? "السائق في الطريق" : "On the way") : "30–45 min"}
            </span>
          </div>

          {/* Stylized Glass Map Representation */}
          <div className="relative h-36 w-full rounded-2xl overflow-hidden border border-border/60 bg-linear-to-b from-accent/5 to-accent/15 p-4 flex flex-col justify-between">
            {/* Subtle grid pattern background */}
            <div
              className="absolute inset-0 opacity-15 pointer-events-none"
              style={{
                backgroundImage:
                  "radial-gradient(#E8592A 1px, transparent 1px), radial-gradient(#F59E0B 1px, transparent 1px)",
                backgroundSize: "20px 20px",
                backgroundPosition: "0 0, 10px 10px",
              }}
            />

            {/* Restaurant Hub */}
            <div className="relative z-10 flex items-center gap-2">
              <div className="flex size-7 items-center justify-center rounded-lg bg-accent text-accent-foreground text-xs font-black">
                TM
              </div>
              <div>
                <p className="text-xs font-bold text-foreground">Taj Mahal Branch</p>
                <p className="text-[10px] text-muted-foreground">Al-Markazia, New Damietta</p>
              </div>
            </div>

            {/* Animated Delivery Route Visual */}
            <div className="relative z-10 my-auto flex items-center justify-between px-6">
              <div className="size-3 rounded-full bg-accent ring-4 ring-accent/30" />
              <div className="relative flex-1 mx-3 border-t-2 border-dashed border-accent/60">
                <motion.div
                  animate={prefersReducedMotion ? { x: 0 } : { x: [0, 120, 0] }}
                  transition={
                    prefersReducedMotion
                      ? { duration: 0 }
                      : { repeat: Infinity, duration: 4, ease: "easeInOut" }
                  }
                  className="absolute -top-3.5 start-0 flex size-7 items-center justify-center rounded-full bg-accent text-accent-foreground shadow-sm"
                >
                  <Bike className="size-4" />
                </motion.div>
              </div>
              <div className="size-3 rounded-full bg-emerald-500 ring-4 ring-emerald-500/30" />
            </div>

            {/* Customer Destination */}
            <div className="relative z-10 flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5 text-muted-foreground">
                <MapPin className="size-3.5 text-accent" />
                <span className="font-semibold text-foreground truncate max-w-xs">
                  {o.area ? `${o.area} — ` : ""}
                  {o.address || "New Damietta"}
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Order Items Breakdown */}
      <section className="glass-card space-y-3 rounded-3xl p-5 shadow-sm text-xs">
        <h2 className="text-sm font-extrabold text-foreground pb-2 border-b border-border/60">
          {lang === "ar" ? "تفاصيل الوجبات والأسعار" : "Items & Pricing Summary"}
        </h2>

        <div className="space-y-2 max-h-60 overflow-y-auto pe-1">
          {o.order_items?.map((item: any) => (
            <div key={item.id} className="flex justify-between gap-2 py-1">
              <div className="min-w-0">
                <p className="font-bold text-foreground">
                  <span className="num text-accent font-extrabold">{item.quantity}×</span>{" "}
                  {pick(item, "name")}
                </p>
                {(lang === "ar" ? item.variant_ar : item.variant_en) && (
                  <p className="text-[11px] text-muted-foreground">
                    {lang === "ar" ? item.variant_ar : item.variant_en}
                  </p>
                )}
              </div>
              <span className="num font-bold text-foreground shrink-0">
                {formatPrice(item.unit_price * item.quantity, lang)}
              </span>
            </div>
          ))}
        </div>

        <div className="space-y-1.5 border-t border-border/60 pt-3">
          <div className="flex justify-between text-muted-foreground">
            <span>{t("subtotal")}</span>
            <span className="num font-semibold">{formatPrice(o.subtotal, lang)}</span>
          </div>
          {o.discount > 0 && (
            <div className="flex justify-between text-emerald-600 dark:text-emerald-400 font-bold">
              <span>{t("discount")}</span>
              <span className="num">- {formatPrice(o.discount, lang)}</span>
            </div>
          )}
          {o.delivery_fee > 0 && (
            <div className="flex justify-between text-muted-foreground">
              <span>{t("deliveryFee")}</span>
              <span className="num font-semibold">{formatPrice(o.delivery_fee, lang)}</span>
            </div>
          )}
          <div className="flex justify-between border-t border-border/60 pt-2 text-base font-black text-foreground">
            <span>{t("total")}</span>
            <span className="num text-accent">{formatPrice(o.total, lang)}</span>
          </div>
        </div>
      </section>

      {/* Customer Support WhatsApp CTA & Menu Return */}
      <div className="flex flex-col gap-3 pt-2">
        {o.status === "delivered" ? (
          <button
            type="button"
            onClick={() => setReviewOpen(true)}
            className="tap flex items-center justify-center gap-2 rounded-full border border-amber-500/40 bg-amber-500/10 py-3 text-xs font-black text-amber-700 dark:text-amber-400 shadow-xs hover:bg-amber-500/20"
          >
            <Star className="size-4" />
            <span>{lang === "ar" ? "قيّم طلبك" : "Rate your order"}</span>
          </button>
        ) : null}

        <div className="grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={reordering}
            onClick={handleReorder}
            className="tap flex items-center justify-center gap-2 rounded-full bg-accent py-3 text-xs font-black text-accent-foreground shadow-md transition-all hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
          >
            <UtensilsCrossed className="size-4" />
            <span>{t("reorder")}</span>
          </button>
          <button
            type="button"
            onClick={handleShare}
            className="tap flex items-center justify-center gap-2 rounded-full border border-border bg-background/60 py-3 text-xs font-black text-foreground shadow-xs hover:bg-background"
          >
            <Share2 className="size-4 text-accent" />
            <span>{lang === "ar" ? "مشاركة" : "Share"}</span>
          </button>
        </div>

        <a
          href={`https://wa.me/${(branch.data?.phone ?? "+201220001234").replace(/[^0-9]/g, "")}?text=${encodeURIComponent(
            `مرحباً مطعم تاج محل، استفسار بخصوص الطلب رقم #${o.order_number}`,
          )}`}
          target="_blank"
          rel="noopener noreferrer"
          className="tap flex items-center justify-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/10 py-3 text-xs font-black text-emerald-600 dark:text-emerald-400 shadow-xs hover:bg-emerald-500/20"
        >
          <MessageCircle className="size-4" />
          <span>{lang === "ar" ? "متابعة الطلب عبر واتساب" : "Support on WhatsApp"}</span>
        </a>

        <Link
          to="/$branchSlug"
          params={{ branchSlug }}
          className="tap flex items-center justify-center rounded-full border border-border bg-background/60 py-3 text-xs font-black text-foreground shadow-xs hover:bg-background"
        >
          {t("backToMenu")}
        </Link>
      </div>

      <ReviewDialog
        orderId={orderId}
        items={
          (o.order_items ?? []) as { item_id?: string | null; name_ar: string; name_en: string }[]
        }
        open={reviewOpen}
        onOpenChange={setReviewOpen}
      />
    </main>
  );
}
