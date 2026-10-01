import type { CartLine } from "@/lib/cart";
import { configuredUnitPrice } from "@/lib/cart";
import type { Item } from "@/lib/types";

type OrderLine = {
  item_id?: string | null;
  quantity: number;
  name_ar?: string;
  name_en?: string;
};

/**
 * Rebuilds cart lines from a past order using the current menu data so prices,
 * options and availability are the live ones (never the historical snapshot).
 * Returns how many lines were added vs. skipped because they are unavailable.
 */
export function buildReorderLines(
  items: Item[],
  orderLines: OrderLine[],
): { lines: Omit<CartLine, "lineId">[]; added: number; skipped: number } {
  const byId = new Map(items.map((item) => [item.id, item]));
  const lines: Omit<CartLine, "lineId">[] = [];
  let skipped = 0;

  for (const ol of orderLines) {
    const item = ol.item_id ? byId.get(ol.item_id) : undefined;
    if (!item || !item.is_available) {
      skipped += 1;
      continue;
    }

    const defaultVariant =
      item.item_variants?.find((v) => v.is_default)?.id ?? item.item_variants?.[0]?.id ?? null;
    const variant = item.item_variants?.find((v) => v.id === defaultVariant) ?? null;

    const optionIds: string[] = [];
    const optionLabelsAr: string[] = [];
    const optionLabelsEn: string[] = [];
    let cannotAutoAdd = false;
    for (const group of item.option_groups ?? []) {
      if (group.is_required) {
        const def =
          group.options?.find((o) => (o as { is_default?: boolean }).is_default) ??
          group.options?.[0];
        if (!def) {
          cannotAutoAdd = true;
          break;
        }
        optionIds.push(def.id);
        optionLabelsAr.push(def.name_ar);
        optionLabelsEn.push(def.name_en);
      }
    }
    if (cannotAutoAdd) {
      skipped += 1;
      continue;
    }

    lines.push({
      itemId: item.id,
      name_ar: item.name_ar,
      name_en: item.name_en,
      image_url: item.image_url,
      unitPrice: configuredUnitPrice(item, defaultVariant, optionIds),
      quantity: Math.max(1, ol.quantity),
      variantId: defaultVariant,
      variantLabelAr: variant?.name_ar ?? null,
      variantLabelEn: variant?.name_en ?? null,
      optionIds,
      optionLabelsAr,
      optionLabelsEn,
      notes: "",
    });
  }

  return { lines, added: lines.length, skipped };
}
