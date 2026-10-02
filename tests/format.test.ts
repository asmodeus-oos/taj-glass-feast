import { describe, expect, it } from "vitest";

import { formatPrice, formatPriceRange, itemPriceLabel, variantRange } from "@/lib/format";
import type { Item, OptionGroup, Variant } from "@/lib/types";

const variant = (over: Partial<Variant> = {}): Variant => ({
  id: "v1",
  item_id: "i1",
  name_ar: "وسط",
  name_en: "Medium",
  price_delta: 0,
  is_default: true,
  sort_order: 1,
  ...over,
});

const optionGroup = (over: Partial<OptionGroup> = {}): OptionGroup => ({
  id: "g1",
  item_id: "i1",
  name_ar: "الإضافات",
  name_en: "Add-ons",
  is_required: false,
  min_select: 0,
  max_select: 4,
  sort_order: 1,
  options: [],
  ...over,
});

const item = (over: Partial<Item> = {}): Item => ({
  id: "i1",
  category_id: "c1",
  name_ar: "وجبة",
  name_en: "Meal",
  description_ar: null,
  description_en: null,
  base_price: 10000,
  image_url: null,
  is_available: true,
  tags: [],
  calories: null,
  sort_order: 1,
  item_variants: [],
  option_groups: [],
  ...over,
});

describe("formatPrice", () => {
  it("converts piastres to a 2-decimal EGP amount", () => {
    expect(formatPrice(10000, "en")).toBe("100.00 EGP");
    expect(formatPrice(265, "en")).toBe("2.65 EGP");
    expect(formatPrice(0, "en")).toBe("0.00 EGP");
  });

  it("uses the Arabic currency unit for Arabic", () => {
    expect(formatPrice(10000, "ar")).toBe("100.00 ج.م");
  });

  it("keeps Western digits in both languages", () => {
    // Arabic-Egypt commonly renders prices in Eastern Arabic numerals, but the
    // app deliberately uses Western digits; this pins that decision so a
    // future "fix" does not silently change every displayed price.
    expect(formatPrice(12345, "ar")).toBe("123.45 ج.م");
    expect(formatPrice(12345, "ar")).not.toMatch(/[٠-٩]/);
  });
});

describe("formatPriceRange", () => {
  it("collapses to a single price when from equals to", () => {
    expect(formatPriceRange(5000, 5000, "en")).toBe("50.00 EGP");
  });

  it("renders a range with an en dash between two values", () => {
    expect(formatPriceRange(10000, 17000, "en")).toBe("100.00 - 170.00 EGP");
  });
});

describe("variantRange", () => {
  it("returns the base price when there are no variants", () => {
    expect(variantRange({ base_price: 8500, item_variants: [] })).toEqual({
      from: 8500,
      to: 8500,
    });
  });

  it("handles a null item_variants list defensively", () => {
    const sparse = { base_price: 8500, item_variants: null } as unknown as Pick<
      Item,
      "base_price" | "item_variants"
    >;
    expect(variantRange(sparse)).toEqual({ from: 8500, to: 8500 });
  });

  it("spans min and max deltas", () => {
    expect(
      variantRange({
        base_price: 10000,
        item_variants: [
          variant({ id: "a", price_delta: 0 }),
          variant({ id: "b", price_delta: 7000 }),
        ],
      }),
    ).toEqual({ from: 10000, to: 17000 });
  });

  it("does not assume the first variant is the cheapest", () => {
    // Guards the ordering assumption: a "Large" listed first with a smaller
    // delta than a later variant must still report the true minimum.
    expect(
      variantRange({
        base_price: 10000,
        item_variants: [
          variant({ id: "large", price_delta: 3000 }),
          variant({ id: "small", price_delta: -1000 }),
        ],
      }),
    ).toEqual({ from: 9000, to: 13000 });
  });
});

describe("itemPriceLabel", () => {
  it("uses the plain price when the item has no variants", () => {
    expect(itemPriceLabel(item(), "en")).toBe("100.00 EGP");
  });

  it("shows a range when variants widen the price", () => {
    const priced = item({
      base_price: 5000,
      item_variants: [variant({ price_delta: 0 }), variant({ id: "v2", price_delta: 2000 })],
    });
    expect(itemPriceLabel(priced, "en")).toBe("50.00 - 70.00 EGP");
  });
});

describe("item and group fixtures", () => {
  it("builds an option group with options for pricing tests", () => {
    const g = optionGroup({
      options: [
        {
          id: "o1",
          group_id: "g1",
          name_ar: "جبنة",
          name_en: "Cheese",
          price_delta: 1500,
          sort_order: 1,
        },
      ],
    });
    expect(g.options?.[0]?.price_delta).toBe(1500);
  });
});
