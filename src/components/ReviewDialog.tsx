import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Star } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useI18n } from "@/i18n";
import { getMyReviewsForOrder, submitReview } from "@/lib/reviews.functions";
import { cn } from "@/lib/utils";

type OrderItem = { item_id?: string | null; name_ar: string; name_en: string };

export function ReviewDialog({
  orderId,
  items,
  open,
  onOpenChange,
}: {
  orderId: string;
  items: OrderItem[];
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { lang, pick } = useI18n();
  const queryClient = useQueryClient();
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [comments, setComments] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  const existing = useQuery({
    queryKey: ["my-reviews", orderId],
    queryFn: () => getMyReviewsForOrder({ data: { orderId } }),
    enabled: open,
  });

  useEffect(() => {
    const map: Record<string, number> = {};
    const cmap: Record<string, string> = {};
    for (const r of existing.data ?? []) {
      if (r.product_id) map[r.product_id] = r.rating;
      if (r.product_id) cmap[r.product_id] = r.comment ?? "";
    }
    setRatings(map);
    setComments(cmap);
  }, [existing.data]);

  const unique = items.filter(
    (it, i, arr) => it.item_id && arr.findIndex((x) => x.item_id === it.item_id) === i,
  );

  const submit = async () => {
    const entries = Object.entries(ratings).filter(([, r]) => r > 0);
    if (entries.length === 0) {
      toast.error(lang === "ar" ? "اختر تقييمك أولاً" : "Please select a rating first");
      return;
    }
    setSaving(true);
    try {
      await Promise.all(
        entries.map(([itemId, rating]) =>
          submitReview({
            data: { orderId, itemId, rating, comment: comments[itemId] ?? "" },
          }),
        ),
      );
      toast.success(lang === "ar" ? "شكراً لتقييمك!" : "Thanks for your review!");
      queryClient.invalidateQueries({ queryKey: ["item-reviews"] });
      onOpenChange(false);
    } catch (err: any) {
      toast.error(err?.message || (lang === "ar" ? "تعذر حفظ التقييم" : "Could not save review"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="glass-3 max-h-[90dvh] w-[calc(100vw-2rem)] max-w-lg overflow-y-auto rounded-3xl border border-border/60 bg-background/95 p-6 shadow-2xl backdrop-blur-3xl">
        <DialogHeader className="text-start">
          <DialogTitle className="text-lg font-black">
            {lang === "ar" ? "قيّم طلبك" : "Rate your order"}
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            {lang === "ar"
              ? "رأيك يساعدنا على التحسين ويساعد الآخرين على الاختيار."
              : "Your feedback helps us improve and helps others choose."}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-3 space-y-4">
          {unique.map((it) => {
            const id = it.item_id as string;
            const value = ratings[id] ?? 0;
            return (
              <div key={id} className="rounded-2xl border border-border/60 bg-card/50 p-3">
                <p className="text-sm font-bold text-foreground">{pick(it, "name")}</p>
                <div className="mt-1.5 flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      key={n}
                      type="button"
                      aria-label={`${n} star`}
                      onClick={() => setRatings((prev) => ({ ...prev, [id]: n }))}
                      className="tap flex size-8 items-center justify-center rounded-full transition-transform hover:scale-110"
                    >
                      <Star
                        className={cn(
                          "size-5",
                          n <= value ? "fill-amber-500 text-amber-500" : "text-muted-foreground/50",
                        )}
                      />
                    </button>
                  ))}
                </div>
                <textarea
                  rows={2}
                  value={comments[id] ?? ""}
                  onChange={(e) => setComments((prev) => ({ ...prev, [id]: e.target.value }))}
                  placeholder={lang === "ar" ? "اكتب تعليقك (اختياري)" : "Add a comment (optional)"}
                  className="mt-2 w-full rounded-xl border border-border bg-background/60 p-2.5 text-xs outline-none focus:ring-2 focus:ring-accent/40"
                />
              </div>
            );
          })}
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={submit}
          className="tap mt-4 w-full rounded-full bg-accent py-3 text-sm font-black text-accent-foreground shadow-md transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
        >
          {saving
            ? lang === "ar"
              ? "جاري الحفظ…"
              : "Saving…"
            : lang === "ar"
              ? "إرسال التقييم"
              : "Submit review"}
        </button>
      </DialogContent>
    </Dialog>
  );
}
