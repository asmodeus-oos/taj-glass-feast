import { describe, expect, it } from "vitest";

import { configuredUnitPrice } from "@/lib/cart";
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

const group = (over: Partial<OptionGroup> = {}): OptionGroup => ({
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

describe("configuredUnitPrice", () => {
  it("returns the base price with no variant and no options", () => {
    expect(configuredUnitPrice(item(), null, [])).toBe(10000);
  });

  it("adds the chosen variant delta", () => {
    const it = item({
      item_variants: [
        variant({ id: "v1", price_delta: 0 }),
        variant({ id: "v2", price_delta: 7000 }),
      ],
    });
    expect(configuredUnitPrice(it, "v2", [])).toBe(17000);
  });

  it("ignores an unknown variant id rather than throwing", () => {
    // The variant list comes from cached menu data, so a stale cart can hold an
    // id that no longer exists. Price must still resolve to the base price.
    const it = item({ item_variants: [variant({ id: "v1", price_delta: 7000 })] });
    expect(configuredUnitPrice(it, "gone", [])).toBe(10000);
  });

  it("adds option deltas across multiple groups", () => {
    const it = item({
      option_groups: [
        group({
          id: "g1",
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
        }),
        group({
          id: "g2",
          options: [
            {
              id: "o2",
              group_id: "g2",
              name_ar: "صوص",
              name_en: "Sauce",
              price_delta: 500,
              sort_order: 1,
            },
          ],
        }),
      ],
    });
    expect(configuredUnitPrice(it, null, ["o1", "o2"])).toBe(12000);
  });

  it("ignores options that were not selected", () => {
    const it = item({
      option_groups: [
        group({
          options: [
            {
              id: "o1",
              group_id: "g1",
              name_ar: "جبنة",
              name_en: "Cheese",
              price_delta: 1500,
              sort_order: 1,
            },
            {
              id: "o2",
              group_id: "g1",
              name_ar: "هالبينو",
              name_en: "Jalapeno",
              price_delta: 1000,
              sort_order: 2,
            },
          ],
        }),
      ],
    });
    expect(configuredUnitPrice(it, null, ["o1"])).toBe(11500);
  });

  it("combines variant and option deltas", () => {
    const it = item({
      base_price: 10900,
      item_variants: [
        variant({ id: "v1", price_delta: 0 }),
        variant({ id: "v2", price_delta: 4000 }),
      ],
      option_groups: [
        group({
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
        }),
      ],
    });
    expect(configuredUnitPrice(it, "v2", ["o1"])).toBe(16400);
  });

  it("tolerates a missing base_price", () => {
    const it = item({ base_price: undefined as unknown as number });
    expect(configuredUnitPrice(it, null, [])).toBe(0);
  });
});
