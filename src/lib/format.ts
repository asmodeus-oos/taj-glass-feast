import type { Item, Variant } from "./types";

/** Minor units (piastres) -> "99.00 EGP" / "99.00 ج.م" (always Western digits). */
export function formatPrice(minor: number, lang: "ar" | "en") {
  const value = (minor / 100).toFixed(2);
  return `${value} ${lang === "ar" ? "ج.م" : "EGP"}`;
}

export function formatPriceRange(from: number, to: number, lang: "ar" | "en") {
  if (from === to) return formatPrice(from, lang);
  const unit = lang === "ar" ? "ج.م" : "EGP";
  return `${(from / 100).toFixed(2)} - ${(to / 100).toFixed(2)} ${unit}`;
}

export function variantRange(item: Pick<Item, "base_price" | "item_variants">) {
  const deltas = (item.item_variants ?? []).map((v: Variant) => v.price_delta);
  if (deltas.length === 0) return { from: item.base_price, to: item.base_price };
  return {
    from: item.base_price + Math.min(...deltas),
    to: item.base_price + Math.max(...deltas),
  };
}

export function itemPriceLabel(item: Item, lang: "ar" | "en") {
  const { from, to } = variantRange(item);
  return formatPriceRange(from, to, lang);
}
