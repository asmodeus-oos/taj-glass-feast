import { AnimatePresence, motion } from "framer-motion";
import { Check, Flame, Star, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";

import { QuantityStepper } from "@/components/QuantityStepper";
import { ItemReviews } from "@/components/ItemReviews";
import { useStorefront } from "@/components/storefront";
import { useIsMobile } from "@/hooks/use-mobile";
import { useModalA11y } from "@/hooks/use-modal-a11y";
import { useI18n } from "@/i18n";
import { configuredUnitPrice, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ItemDetail() {
  const { activeItem, editing, closeItem } = useStorefront();
  const { dir } = useI18n();
  const isMobile = useIsMobile();
  const dialogRef = useRef<HTMLDivElement>(null);
  useModalA11y(Boolean(activeItem), closeItem, { initialFocusRef: dialogRef });

  return (
    <AnimatePresence>
      {activeItem ? (
        <motion.div
          key="overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.22 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={closeItem}
        >
          <motion.div
            ref={dialogRef}
            tabIndex={-1}
            role="dialog"
            aria-modal="true"
            aria-label={activeItem.name_en}
            dir={dir}
            initial={isMobile ? { y: "100%" } : { opacity: 0, scale: 0.94, y: 16 }}
            animate={isMobile ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
            exit={isMobile ? { y: "100%" } : { opacity: 0, scale: 0.94, y: 16 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
            onClick={(e) => e.stopPropagation()}
            className="glass-3 specular-glow flex max-h-[90dvh] w-full max-w-lg flex-col overflow-hidden rounded-t-[32px] border-b-0 shadow-2xl sm:rounded-[32px] sm:border-b"
          >
            {/* Mobile Sheet Drag Handle */}
            <div className="flex justify-center pt-2.5 pb-1 sm:hidden">
              <div className="h-1.5 w-12 rounded-full bg-foreground/20" />
            </div>

            <Body key={`${activeItem.id}-${editing?.line.lineId ?? "new"}`} item={activeItem} />
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function Body({ item }: { item: NonNullable<ReturnType<typeof useStorefront>["activeItem"]> }) {
  const { editing, closeItem } = useStorefront();
  const { t, pick, lang } = useI18n();
  const { lines, addLine, updateLine } = useCart();

  const defaultVariant =
    item.item_variants.find((v) => v.is_default)?.id ?? item.item_variants[0]?.id ?? null;

  /*
   * The menu cards no longer carry a quantity stepper, so this popup is the
   * only place quantity is chosen. When it is opened for an item already in the
   * cart we seed the stepper with the current quantity rather than 1, otherwise
   * "Add" would silently appear to do nothing for a customer who has 3 of
   * something and taps Add again.
   *
   * Only counted when not editing: the edit path starts from the line being
   * edited so it can be replaced rather than merged.
   */
  const existingForItem = useMemo(
    () => (editing ? null : (lines.find((l) => l.itemId === item.id) ?? null)),
    [editing, lines, item.id],
  );

  // Only real data, matching the menu card: no reviews yet means no chip.
  const displayRating = typeof item.rating === "number" && item.rating > 0 ? item.rating : null;
  const reviewCount =
    typeof item.review_count === "number" && item.review_count > 0 ? item.review_count : null;

  const images =
    item.gallery_images && item.gallery_images.length > 0
      ? item.gallery_images
      : item.image_url
        ? [item.image_url]
        : [];

  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [variantId, setVariantId] = useState<string | null>(
    editing?.line.variantId ?? defaultVariant,
  );
  const [optionIds, setOptionIds] = useState<string[]>(editing?.line.optionIds ?? []);
  const [quantity, setQuantity] = useState(
    editing?.line.quantity ?? existingForItem?.quantity ?? 1,
  );
  const [notes, setNotes] = useState(editing?.line.notes ?? "");

  useEffect(() => {
    // Preselect the default option of each required single-choice group.
    if (editing) return;
    const preset = item.option_groups
      .filter(
        (g) => g.is_required && (g.max_select === 1 || g.min_select > 0) && g.options.length > 0,
      )
      .map((g) => {
        const def = g.options.find((o: any) => o.is_default);
        return def ? def.id : g.options[0]!.id;
      });
    if (preset.length) setOptionIds((prev) => [...new Set([...prev, ...preset])]);
  }, [editing, item]);

  const unitPrice = useMemo(
    () => configuredUnitPrice(item, variantId, optionIds),
    [item, variantId, optionIds],
  );

  const missingRequired = item.option_groups.some(
    (g) =>
      g.is_required &&
      g.options.filter((o) => optionIds.includes(o.id)).length < Math.max(1, g.min_select),
  );

  const toggleOption = (
    groupId: string,
    optionId: string,
    max: number,
    isRequired: boolean,
    options: string[],
  ) => {
    setOptionIds((prev) => {
      // In a single-choice required group (e.g. choose drink for Family Feast),
      // tapping the already selected choice keeps it selected (radio button behavior).
      if (max === 1 && isRequired) {
        return [...prev.filter((id) => !options.includes(id)), optionId];
      }

      if (prev.includes(optionId)) return prev.filter((id) => id !== optionId);
      const inGroup = prev.filter((id) => options.includes(id));
      if (max === 1) return [...prev.filter((id) => !options.includes(id)), optionId];
      if (inGroup.length >= max) return prev;
      return [...prev, optionId];
    });
  };

  const submit = () => {
    if (!item.is_available) return;
    const variant = item.item_variants.find((v) => v.id === variantId) ?? null;
    const selected = item.option_groups
      .flatMap((g) => g.options)
      .filter((o) => optionIds.includes(o.id));
    const payload = {
      itemId: item.id,
      name_ar: item.name_ar,
      name_en: item.name_en,
      image_url: images[activeImageIdx] || item.image_url,
      unitPrice,
      quantity,
      variantId,
      variantLabelAr: variant?.name_ar ?? null,
      variantLabelEn: variant?.name_en ?? null,
      optionIds,
      optionLabelsAr: selected.map((o) => o.name_ar),
      optionLabelsEn: selected.map((o) => o.name_en),
      notes: notes.trim(),
    };
    if (editing) {
      updateLine(editing.line.lineId, payload);
      toast.success(t("updateItem"));
    } else {
      addLine(payload);
      toast.success(t("addedToCart"));
    }
    closeItem();
  };

  return (
    <>
      <div className="relative shrink-0 overflow-hidden bg-muted/60">
        {images.length > 0 ? (
          <img
            src={images[activeImageIdx]}
            alt={pick(item, "name")}
            width={800}
            height={500}
            className="h-56 w-full object-cover sm:h-64 transition-all duration-300"
          />
        ) : null}
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30 pointer-events-none" />

        {/* Multi-image thumbnail pills */}
        {images.length > 1 && (
          <div className="absolute bottom-3 inset-x-0 flex items-center justify-center gap-1.5 z-10">
            {images.map((img, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={cn(
                  "size-2.5 rounded-full transition-all",
                  activeImageIdx === idx ? "w-6 bg-accent shadow-sm" : "bg-white/60 hover:bg-white",
                )}
                aria-label={`View photo ${idx + 1}`}
              />
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={closeItem}
          aria-label={t("back")}
          className="glass-2 tap absolute top-3.5 flex size-9 items-center justify-center rounded-full shadow-lg hover:scale-105 active:scale-95 transition-transform ltr:right-3.5 rtl:left-3.5"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5">
        <div className="space-y-2">
          <div className="flex items-start justify-between gap-3">
            <h2 className="text-xl font-black tracking-tight text-foreground">
              {pick(item, "name")}
            </h2>
            <div className="flex flex-col items-end shrink-0">
              <span className="num text-lg font-black text-accent">
                {formatPrice(unitPrice, lang)}
              </span>
              {item.compare_at_price && item.compare_at_price > item.base_price && (
                <span className="num text-xs text-muted-foreground line-through">
                  {formatPrice(item.compare_at_price, lang)}
                </span>
              )}
            </div>
          </div>

          {/* Rating + calories, mirrored against the price above to match the card */}
          {displayRating != null || item.calories ? (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {displayRating != null ? (
                <span className="flex items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-xs leading-none">
                  <Star className="size-3.5 shrink-0 fill-amber-500 text-amber-500" />
                  <span className="num font-black text-amber-700 dark:text-amber-400">
                    {displayRating.toFixed(1)}
                  </span>
                  {reviewCount != null ? (
                    <span className="num text-[11px] font-bold text-muted-foreground">
                      ({reviewCount})
                    </span>
                  ) : null}
                </span>
              ) : null}
              {item.calories ? (
                <span className="flex items-center gap-1 rounded-full border border-border/60 bg-muted/25 px-2.5 py-1 text-xs leading-none text-muted-foreground">
                  <Flame className="size-3.5 shrink-0 text-accent" />
                  <span className="num font-black text-foreground">{item.calories}</span>
                  <span className="text-[11px] font-bold">{lang === "ar" ? "سعرة" : "kcal"}</span>
                </span>
              ) : null}
            </div>
          ) : null}

          {pick(item, "description") ? (
            <p className="text-sm leading-relaxed text-muted-foreground">
              {pick(item, "description")}
            </p>
          ) : null}

          {/* Dietary Tags */}
          {item.dietary_tags && item.dietary_tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {item.dietary_tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-[10px] font-black text-accent uppercase"
                >
                  {tag.replace("_", " ")}
                </span>
              ))}
            </div>
          )}

          {/* Nutrition Macros Pills */}
          {item.calories || item.protein_g || item.carbs_g || item.fat_g ? (
            <div className="grid grid-cols-4 gap-2 rounded-2xl border border-border/60 glass-1 p-2.5 text-center mt-2">
              <div>
                <span className="block text-[9px] uppercase font-bold text-muted-foreground">
                  {lang === "ar" ? "سعرات" : "Calories"}
                </span>
                <span className="num text-xs font-black text-foreground">
                  {item.calories ?? "—"}
                </span>
              </div>
              <div>
                <span className="block text-[9px] uppercase font-bold text-muted-foreground">
                  {lang === "ar" ? "بروتين" : "Protein"}
                </span>
                <span className="num text-xs font-black text-foreground">
                  {item.protein_g ? `${item.protein_g}g` : "—"}
                </span>
              </div>
              <div>
                <span className="block text-[9px] uppercase font-bold text-muted-foreground">
                  {lang === "ar" ? "كارب" : "Carbs"}
                </span>
                <span className="num text-xs font-black text-foreground">
                  {item.carbs_g ? `${item.carbs_g}g` : "—"}
                </span>
              </div>
              <div>
                <span className="block text-[9px] uppercase font-bold text-muted-foreground">
                  {lang === "ar" ? "دهون" : "Fat"}
                </span>
                <span className="num text-xs font-black text-foreground">
                  {item.fat_g ? `${item.fat_g}g` : "—"}
                </span>
              </div>
            </div>
          ) : null}

          {/* Allergens Warning Alert */}
          {item.allergens && item.allergens.length > 0 && (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-500 font-medium">
              <span className="font-bold me-1.5">
                {lang === "ar" ? "⚠️ مسببات حساسية:" : "⚠️ Contains Allergens:"}
              </span>
              <span>{item.allergens.join(", ")}</span>
            </div>
          )}
        </div>

        {/* Variants (Sizes) */}
        {item.item_variants.length > 0 ? (
          <fieldset className="space-y-2.5">
            <legend className="text-sm font-extrabold flex items-center gap-1.5 text-foreground">
              <span>{t("chooseOne")}</span>
              <span className="text-xs font-black text-accent bg-accent/10 px-2 py-0.5 rounded-full">
                {t("required")}
              </span>
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
              {item.item_variants.map((v) => {
                const active = variantId === v.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setVariantId(v.id)}
                    className={cn(
                      "tap flex flex-1 items-center justify-between gap-2 rounded-2xl border p-3 text-xs sm:text-sm font-bold transition-all duration-200",
                      active
                        ? "border-accent bg-accent text-accent-foreground shadow-sm scale-101"
                        : "border-border bg-card/60 hover:bg-card text-foreground",
                    )}
                  >
                    <span>{pick(v, "name")}</span>
                    {v.price_delta ? (
                      <span
                        className={cn(
                          "num text-xs font-extrabold",
                          active ? "text-accent-foreground" : "text-accent",
                        )}
                      >
                        +{formatPrice(v.price_delta, lang)}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ) : null}

        {/* Add-ons & Modifiers */}
        {item.option_groups.map((group) => (
          <fieldset key={group.id} className="space-y-2.5">
            <legend className="text-sm font-extrabold flex items-center justify-between text-foreground">
              <span>{pick(group, "name")}</span>
              <span
                className={cn(
                  "text-xs px-2 py-0.5 rounded-full font-bold",
                  group.is_required
                    ? "bg-accent/10 text-accent font-black"
                    : "bg-muted text-muted-foreground",
                )}
              >
                {group.is_required
                  ? t("required")
                  : group.max_select > 1
                    ? t("chooseUpTo", { n: group.max_select })
                    : t("optional")}
              </span>
            </legend>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {group.options.map((o) => {
                const ids = group.options.map((x) => x.id);
                const active = optionIds.includes(o.id);
                const isRadio = (group.max_select || 1) === 1;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() =>
                      toggleOption(
                        group.id,
                        o.id,
                        group.max_select || 1,
                        Boolean(group.is_required),
                        ids,
                      )
                    }
                    className={cn(
                      "tap flex items-center justify-between gap-2 rounded-2xl border p-3 text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer",
                      active
                        ? "border-accent bg-accent/15 text-foreground shadow-xs ring-1 ring-accent/30"
                        : "border-border bg-card/60 hover:bg-card text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className={cn(
                          "size-4 border flex items-center justify-center transition-colors shrink-0",
                          isRadio ? "rounded-full" : "rounded-md",
                          active
                            ? "border-accent bg-accent text-accent-foreground"
                            : "border-border bg-background/50",
                        )}
                      >
                        {active ? (
                          isRadio ? (
                            <div className="size-1.5 rounded-full bg-accent-foreground" />
                          ) : (
                            <Check className="size-3 stroke-[3]" />
                          )
                        ) : null}
                      </div>
                      <span>{pick(o, "name")}</span>
                    </div>
                    {o.price_delta ? (
                      <span className="num text-xs font-black text-accent">
                        +{formatPrice(o.price_delta, lang)}
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}

        {/* Real customer reviews */}
        <ItemReviews itemId={item.id} />

        {/* Special Instructions Notes */}
        <div className="space-y-2">
          <label htmlFor="notes" className="text-sm font-extrabold text-foreground">
            {t("specialInstructions")}
          </label>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t("specialInstructionsPlaceholder")}
            rows={2}
            className="w-full rounded-2xl border border-border bg-background/60 p-3 text-sm outline-none focus:ring-2 focus:ring-accent/40"
          />
        </div>
      </div>

      {/* Sticky Bottom Action Bar */}
      <div className="glass-2 sticky bottom-0 flex shrink-0 items-center gap-3 border-x-0 border-b-0 px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl backdrop-blur-xl">
        <QuantityStepper
          value={quantity}
          size="md"
          className="shadow-xs"
          onDecrement={() => setQuantity((q) => Math.max(1, q - 1))}
          onIncrement={() => setQuantity((q) => Math.min(20, q + 1))}
        />
        <button
          type="button"
          disabled={!item.is_available || missingRequired}
          onClick={submit}
          className="tap flex flex-1 items-center justify-between rounded-full bg-accent px-5 py-3 font-extrabold text-accent-foreground shadow-md transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
        >
          <span>
            {!item.is_available
              ? t("unavailable")
              : missingRequired
                ? lang === "ar"
                  ? "يرجى تحديد الخيارات المطلوبة"
                  : "Please select required options"
                : editing
                  ? t("updateItem")
                  : t("addToCart")}
          </span>
          <span className="num text-sm font-black">{formatPrice(unitPrice * quantity, lang)}</span>
        </button>
      </div>
    </>
  );
}
