import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Copy, Ticket } from "lucide-react";
import { toast } from "sonner";

import { useI18n } from "@/i18n";
import { formatPrice } from "@/lib/format";
import { getActiveOffers } from "@/lib/orders.functions";

/** Compact, RTL-aware rail of active promo codes (read via a server function). */
export function OffersStrip() {
  const { lang } = useI18n();
  const fetchOffers = useServerFn(getActiveOffers);
  const offers = useQuery({
    queryKey: ["offers"],
    queryFn: () => fetchOffers(),
    staleTime: 5 * 60_000,
  });
  const list = offers.data ?? [];

  if (list.length === 0) return null;

  const copy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    toast.success(lang === "ar" ? `تم نسخ الكود ${code}` : `Copied code ${code}`);
  };

  return (
    <section aria-label={lang === "ar" ? "العروض الحالية" : "Current offers"} className="mb-6">
      <h2 className="mb-3 flex items-center gap-2 text-sm font-black text-foreground">
        <Ticket className="size-4 text-accent" />
        {lang === "ar" ? "عروض وخصومات" : "Offers & discounts"}
      </h2>
      <div className="-mx-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-1 no-scrollbar md:mx-0 md:px-0">
        {list.map((offer) => {
          const label =
            offer.discount_type === "percentage"
              ? lang === "ar"
                ? `خصم ${offer.discount_value}%`
                : `${offer.discount_value}% off`
              : lang === "ar"
                ? `خصم ${formatPrice(offer.discount_value, lang)}`
                : `${formatPrice(offer.discount_value, lang)} off`;
          return (
            <button
              key={offer.code}
              type="button"
              onClick={() => copy(offer.code)}
              className="glass-2 specular-glow flex w-[min(70vw,16rem)] shrink-0 snap-start items-center gap-3 rounded-2xl border border-accent/30 bg-accent/8 p-3.5 text-start transition-transform hover:-translate-y-0.5"
            >
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-accent text-sm font-black text-accent-foreground">
                %
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-black text-foreground">{label}</p>
                <p className="text-[11px] text-muted-foreground">
                  {offer.min_order_amount > 0
                    ? lang === "ar"
                      ? `حد أدنى ${formatPrice(offer.min_order_amount, lang)}`
                      : `Min. ${formatPrice(offer.min_order_amount, lang)}`
                    : lang === "ar"
                      ? "بدون حد أدنى"
                      : "No minimum"}
                </p>
                <span className="num mt-0.5 inline-block rounded-md border border-dashed border-accent/50 bg-background/60 px-2 py-0.5 text-[11px] font-black tracking-wider text-accent">
                  {offer.code}
                </span>
              </div>
              <Copy className="size-4 shrink-0 text-accent" />
            </button>
          );
        })}
      </div>
    </section>
  );
}
