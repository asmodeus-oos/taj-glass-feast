import { useQuery } from "@tanstack/react-query";
import { Star } from "lucide-react";

import { useI18n } from "@/i18n";
import { getItemReviews } from "@/lib/reviews.functions";
import { cn } from "@/lib/utils";

/** Real review list + aggregate shown inside the item detail modal. */
export function ItemReviews({ itemId }: { itemId: string }) {
  const { lang } = useI18n();
  const query = useQuery({
    queryKey: ["item-reviews", itemId],
    queryFn: () => getItemReviews({ data: { itemId, limit: 6 } }),
    staleTime: 5 * 60_000,
  });

  const data = query.data;
  if (!data || data.summary.count === 0) return null;

  return (
    <section className="space-y-3" aria-label={lang === "ar" ? "التقييمات" : "Reviews"}>
      <div className="flex items-center gap-3 rounded-2xl border border-border/60 glass-1 p-3">
        <div className="text-center">
          <p className="num text-2xl font-black text-accent">{data.summary.average.toFixed(1)}</p>
          <div className="mt-0.5 flex">
            {[1, 2, 3, 4, 5].map((n) => (
              <Star
                key={n}
                className={cn(
                  "size-3",
                  n <= Math.round(data.summary.average)
                    ? "fill-amber-500 text-amber-500"
                    : "text-muted-foreground/40",
                )}
              />
            ))}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">
          {lang === "ar"
            ? `${data.summary.count} تقييم من عملائنا`
            : `${data.summary.count} customer review${data.summary.count === 1 ? "" : "s"}`}
        </p>
      </div>

      <ul className="space-y-2">
        {data.reviews.map((r) => (
          <li key={r.id} className="rounded-2xl border border-border/50 bg-card/40 p-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-foreground">{r.customerName}</span>
              <div className="flex">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star
                    key={n}
                    className={cn(
                      "size-3",
                      n <= r.rating ? "fill-amber-500 text-amber-500" : "text-muted-foreground/30",
                    )}
                  />
                ))}
              </div>
            </div>
            {r.comment ? (
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{r.comment}</p>
            ) : null}
          </li>
        ))}
      </ul>
    </section>
  );
}
