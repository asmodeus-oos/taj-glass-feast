import { describe, expect, it } from "vitest";

import { buildReorderLines } from "@/lib/reorder";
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
  name_ar: "اختر المشروب",
  name_en: "Choose your drink",
  is_required: false,
  min_select: 0,
  max_select: 1,
  sort_order: 1,
  options: [],
  ...over,
});

const item = (over: Partial<Item> = {}): Item => ({
  id: "i1",
  category_id: "c1",
  name_ar: "وجبة كباب",
  name_en: "Kebab Meal",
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

describe("buildReorderLines", () => {
  it("returns nothing for an empty order", () => {
    expect(buildReorderLines([item()], [])).toEqual({ lines: [], added: 0, skipped: 0 });
  });

  it("rebuilds a line using the current price, not a historical snapshot", () => {
    // The order line carries no price at all: pricing always comes from the
    // live menu, which is the whole point of the helper.
    const result = buildReorderLines(
      [item({ base_price: 12000 })],
      [{ item_id: "i1", quantity: 2 }],
    );
    expect(result.added).toBe(1);
    expect(result.skipped).toBe(0);
    expect(result.lines[0]?.unitPrice).toBe(12000);
    expect(result.lines[0]?.quantity).toBe(2);
  });

  it("skips an item that is no longer on the menu", () => {
    const result = buildReorderLines([item()], [{ item_id: "deleted-item", quantity: 1 }]);
    expect(result.added).toBe(0);
    expect(result.skipped).toBe(1);
  });

  it("skips an item that is currently unavailable", () => {
    const result = buildReorderLines(
      [item({ is_available: false })],
      [{ item_id: "i1", quantity: 1 }],
    );
    expect(result.added).toBe(0);
    expect(result.skipped).toBe(1);
  });

  it("skips order lines that predate item_id being recorded", () => {
    // getOrder does not always return item_id, and matching by name would be
    // unsafe, so such lines are skipped rather than guessed at.
    const result = buildReorderLines([item()], [{ item_id: null, quantity: 1 }]);
    expect(result.added).toBe(0);
    expect(result.skipped).toBe(1);
  });

  it("prefers the default variant and prices it accordingly", () => {
    const it = item({
      item_variants: [
        variant({ id: "v-large", name_en: "Large", price_delta: 4000, is_default: false }),
        variant({ id: "v-med", name_en: "Medium", price_delta: 0, is_default: true }),
      ],
    });
    const result = buildReorderLines([it], [{ item_id: "i1", quantity: 1 }]);
    expect(result.lines[0]?.variantId).toBe("v-med");
    expect(result.lines[0]?.unitPrice).toBe(10000);
    expect(result.lines[0]?.variantLabelEn).toBe("Medium");
  });

  it("falls back to the first variant when none is marked default", () => {
    const it = item({
      item_variants: [
        variant({ id: "v-a", price_delta: 1000, is_default: false }),
        variant({ id: "v-b", price_delta: 2000, is_default: false }),
      ],
    });
    const result = buildReorderLines([it], [{ item_id: "i1", quantity: 1 }]);
    expect(result.lines[0]?.variantId).toBe("v-a");
  });

  it("auto-selects a default option for each required group", () => {
    const it = item({
      option_groups: [
        group({
          is_required: true,
          min_select: 1,
          options: [
            {
              id: "o-coke",
              group_id: "g1",
              name_ar: "كوكاكولا",
              name_en: "Coca-Cola",
              price_delta: 0,
              sort_order: 1,
            },
          ],
        }),
      ],
    });
    const result = buildReorderLines([it], [{ item_id: "i1", quantity: 1 }]);
    expect(result.added).toBe(1);
    expect(result.lines[0]?.optionIds).toEqual(["o-coke"]);
    expect(result.lines[0]?.optionLabelsEn).toEqual(["Coca-Cola"]);
    expect(result.lines[0]?.unitPrice).toBe(10000);
  });

  it("skips rather than guessing when a required group has no options", () => {
    // Auto-adding a meal without its required drink would produce a wrong
    // order, so the line is skipped and reported.
    const it = item({ option_groups: [group({ is_required: true, options: [] })] });
    const result = buildReorderLines([it], [{ item_id: "i1", quantity: 1 }]);
    expect(result.added).toBe(0);
    expect(result.skipped).toBe(1);
  });

  it("keeps optional groups unselected", () => {
    const it = item({
      option_groups: [
        group({
          is_required: false,
          options: [
            {
              id: "o-cheese",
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
    const result = buildReorderLines([it], [{ item_id: "i1", quantity: 1 }]);
    expect(result.lines[0]?.optionIds).toEqual([]);
    expect(result.lines[0]?.unitPrice).toBe(10000);
  });

  it("clamps a zero or negative quantity to one", () => {
    const result = buildReorderLines(
      [item()],
      [
        { item_id: "i1", quantity: 0 },
        { item_id: "i1", quantity: -3 },
      ],
    );
    expect(result.lines.map((l) => l.quantity)).toEqual([1, 1]);
  });

  it("reports added and skipped counts independently", () => {
    const items = [item({ id: "ok" }), item({ id: "gone", is_available: false })];
    const result = buildReorderLines(items, [
      { item_id: "ok", quantity: 1 },
      { item_id: "gone", quantity: 1 },
      { item_id: "unknown", quantity: 4 },
    ]);
    expect(result.added).toBe(1);
    expect(result.skipped).toBe(2);
    expect(result.lines).toHaveLength(1);
  });

  it("copies bilingual names and clears notes", () => {
    const result = buildReorderLines([item()], [{ item_id: "i1", quantity: 1 }]);
    expect(result.lines[0]?.name_ar).toBe("وجبة كباب");
    expect(result.lines[0]?.name_en).toBe("Kebab Meal");
    expect(result.lines[0]?.notes).toBe("");
  });
});
