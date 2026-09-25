import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { useStorefront } from "@/components/storefront";
import { useIsMobile } from "@/hooks/use-mobile";
import { useI18n } from "@/i18n";
import { configuredUnitPrice, useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export function ItemDetail() {
  const { activeItem, editing, closeItem } = useStorefront();
  const isMobile = useIsMobile();

  return (
    <AnimatePresence>
      {activeItem ? (
        <motion.div
          key="overlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center"
          onClick={closeItem}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            initial={isMobile ? { y: "100%" } : { opacity: 0, scale: 0.96 }}
            animate={isMobile ? { y: 0 } : { opacity: 1, scale: 1 }}
            exit={isMobile ? { y: "100%" } : { opacity: 0, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 300, damping: 32 }}
            onClick={(e) => e.stopPropagation()}
            className="glass flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-b-none sm:rounded-b-lg"
          >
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
  const { addLine, updateLine } = useCart();

  const defaultVariant =
    item.item_variants.find((v) => v.is_default)?.id ?? item.item_variants[0]?.id ?? null;

  const [variantId, setVariantId] = useState<string | null>(editing?.line.variantId ?? defaultVariant);
  const [optionIds, setOptionIds] = useState<string[]>(editing?.line.optionIds ?? []);
  const [quantity, setQuantity] = useState(editing?.line.quantity ?? 1);
  const [notes, setNotes] = useState(editing?.line.notes ?? "");

  useEffect(() => {
    // Preselect the first option of each required single-choice group.
    if (editing) return;
    const preset = item.option_groups
      .filter((g) => g.is_required && g.max_select === 1 && g.options.length > 0)
      .map((g) => g.options[0]!.id);
    if (preset.length) setOptionIds((prev) => [...new Set([...prev, ...preset])]);
  }, [editing, item]);

  const unitPrice = useMemo(
    () => configuredUnitPrice(item, variantId, optionIds),
    [item, variantId, optionIds],
  );

  const missingRequired = item.option_groups.some(
    (g) => g.is_required && g.options.filter((o) => optionIds.includes(o.id)).length < Math.max(1, g.min_select),
  );

  const toggleOption = (groupId: string, optionId: string, max: number, options: string[]) => {
    setOptionIds((prev) => {
      if (prev.includes(optionId)) return prev.filter((id) => id !== optionId);
      const inGroup = prev.filter((id) => options.includes(id));
      if (max === 1) return [...prev.filter((id) => !options.includes(id)), optionId];
      if (inGroup.length >= max) return prev;
      return [...prev, optionId];
    });
  };

  const submit = () => {
    const variant = item.item_variants.find((v) => v.id === variantId) ?? null;
    const selected = item.option_groups.flatMap((g) => g.options).filter((o) => optionIds.includes(o.id));
    const payload = {
      itemId: item.id,
      name_ar: item.name_ar,
      name_en: item.name_en,
      image_url: item.image_url,
      unitPrice,
      quantity,
      variantId,
      variantLabelAr: variant?.name_ar ?? null,
      variantLabelEn: variant?.name_en ?? null,
      optionIds,
      optionLabelsAr: selected.map((o) => o.name_ar),
      optionLabelsEn: selected.map((o) => o.name_en),
      notes,
    };
    if (editing) updateLine(editing.line.lineId, payload);
    else addLine(payload);
    toast.success(t("addedToCart"));
    closeItem();
  };

  return (
    <>
      <div className="relative shrink-0">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={pick(item, "name")}
            width={800}
            height={500}
            className="h-52 w-full object-cover sm:h-60"
          />
        ) : null}
        <button
          type="button"
          onClick={closeItem}
          aria-label={t("back")}
          className="glass tap absolute top-3 flex items-center justify-center rounded-full ltr:right-3 rtl:left-3"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
        <div className="space-y-1">
          <h2 className="font-bold">{pick(item, "name")}</h2>
          {pick(item, "description") ? (
            <p className="text-sm text-muted-foreground">{pick(item, "description")}</p>
          ) : null}
          {item.calories ? (
            <p className="num text-xs text-muted-foreground">{t("calories", { n: item.calories })}</p>
          ) : null}
        </div>

        {item.item_variants.length > 0 ? (
          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">
              {t("chooseOne")} <span className="text-accent">{t("required")}</span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {item.item_variants.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => setVariantId(v.id)}
                  className={cn(
                    "tap rounded-sm border px-3 py-2 text-sm transition-colors duration-200",
                    variantId === v.id
                      ? "border-accent bg-accent text-accent-foreground"
                      : "border-border bg-card",
                  )}
                >
                  {pick(v, "name")}
                  {v.price_delta ? (
                    <span className="num ms-1 text-xs">+{(v.price_delta / 100).toFixed(2)}</span>
                  ) : null}
                </button>
              ))}
            </div>
          </fieldset>
        ) : null}

        {item.option_groups.map((group) => (
          <fieldset key={group.id} className="space-y-2">
            <legend className="text-sm font-semibold">
              {pick(group, "name")}{" "}
              <span className={group.is_required ? "text-accent" : "text-muted-foreground"}>
                {group.is_required
                  ? t("required")
                  : group.max_select > 1
                    ? t("chooseUpTo", { n: group.max_select })
                    : t("optional")}
              </span>
            </legend>
            <div className="flex flex-wrap gap-2">
              {group.options.map((o) => {
                const ids = group.options.map((x) => x.id);
                const active = optionIds.includes(o.id);
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => toggleOption(group.id, o.id, group.max_select || 1, ids)}
                    className={cn(
                      "tap rounded-sm border px-3 py-2 text-sm transition-colors duration-200",
                      active
                        ? "border-accent bg-accent text-accent-foreground"
                        : "border-border bg-card",
                    )}
                  >
                    {pick(o, "name")}
                    {o.price_delta ? (
                      <span className="num ms-1 text-xs">+{(o.price_delta / 100).toFixed(2)}</span>
                    ) : null}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ))}

        <div className="space-y-2">
          <label htmlFor="notes" className="text-sm font-semibold">
            {t("specialInstructions")}
          </label>
          <textarea
            id="notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t("specialInstructionsPlaceholder")}
            rows={2}
            className="w-full rounded-sm border border-border bg-card p-3 text-sm"
          />
        </div>
      </div>

      <div className="glass sticky bottom-0 flex shrink-0 items-center gap-3 rounded-none border-x-0 border-b-0 p-3">
        <div className="flex items-center gap-1 rounded-sm border border-border bg-card">
          <button
            type="button"
            aria-label="-"
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="tap flex items-center justify-center"
          >
            <Minus className="size-4" />
          </button>
          <span className="num w-8 text-center font-bold">{quantity}</span>
          <button
            type="button"
            aria-label="+"
            onClick={() => setQuantity((q) => Math.min(20, q + 1))}
            className="tap flex items-center justify-center"
          >
            <Plus className="size-4" />
          </button>
        </div>
        <button
          type="button"
          disabled={missingRequired}
          onClick={submit}
          className="tap flex flex-1 items-center justify-center gap-2 rounded-sm bg-accent px-4 font-bold text-accent-foreground transition-transform duration-200 ease-out active:scale-[0.98] disabled:opacity-50"
        >
          <span>{editing ? t("updateItem") : t("addToCart")}</span>
          <span className="num">{formatPrice(unitPrice * quantity, lang)}</span>
        </button>
      </div>
    </>
  );
}
