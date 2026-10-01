import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const lineSchema = z.object({
  itemId: z.string().uuid(),
  variantId: z.string().uuid().nullable(),
  optionIds: z.array(z.string().uuid()).max(20),
  quantity: z.number().int().min(1).max(50),
  notes: z.string().max(300).default(""),
});

const orderSchema = z
  .object({
    branchSlug: z.string().min(1).max(80),
    orderType: z.enum(["delivery", "pickup", "dinein"]),
    name: z.string().trim().min(2).max(80),
    phone: z.string().trim().regex(/^\+?[0-9 ]{8,16}$/),
    area: z.string().trim().max(80).optional().default(""),
    address: z.string().trim().max(300).optional().default(""),
    notes: z.string().trim().max(500).optional().default(""),
    promo: z.string().max(20).nullable(),
    lines: z.array(lineSchema).min(1).max(40),
  })
  .refine((d) => d.orderType !== "delivery" || (d.area.length > 0 && d.address.length >= 5), {
    message: "Address required for delivery",
  });

const DELIVERY_FEE = 2500;
const PROMOS: Record<string, number> = { TAJ10: 0.1, WELCOME: 0.15 };

export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => orderSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: branch, error: bErr } = await supabaseAdmin
      .from("branches")
      .select("id")
      .eq("slug", data.branchSlug)
      .eq("is_active", true)
      .maybeSingle();
    if (bErr || !branch) throw new Error("Branch not found");

    const ids = [...new Set(data.lines.map((l) => l.itemId))];
    const { data: items, error: iErr } = await supabaseAdmin
      .from("items")
      .select(
        "id, name_ar, name_en, base_price, is_available, categories!inner(branch_id), item_variants(id, name_ar, name_en, price_delta), option_groups(id, is_required, min_select, max_select, options(id, name_ar, name_en, price_delta))",
      )
      .in("id", ids);
    if (iErr || !items) throw new Error("Could not load menu");

    const rows = data.lines.map((line) => {
      const item = items.find((i) => i.id === line.itemId);
      if (!item || !item.is_available || (item.categories as { branch_id: string }).branch_id !== branch.id)
        throw new Error("An item is no longer available");
      const variant = line.variantId ? item.item_variants.find((v) => v.id === line.variantId) : null;
      if (line.variantId && !variant) throw new Error("Invalid size");
      if (!line.variantId && item.item_variants.length > 0) throw new Error("Size required");
      const allOptions = item.option_groups.flatMap((g) => g.options);
      const selected = line.optionIds.map((id) => {
        const o = allOptions.find((x) => x.id === id);
        if (!o) throw new Error("Invalid option");
        return o;
      });
      for (const g of item.option_groups) {
        const n = g.options.filter((o) => line.optionIds.includes(o.id)).length;
        if (n > g.max_select || n < (g.is_required ? Math.max(1, g.min_select) : g.min_select))
          throw new Error("Invalid options");
      }
      const unit =
        item.base_price + (variant?.price_delta ?? 0) + selected.reduce((s, o) => s + o.price_delta, 0);
      return {
        item_id: item.id,
        name_ar: item.name_ar,
        name_en: item.name_en,
        variant_ar: variant?.name_ar ?? null,
        variant_en: variant?.name_en ?? null,
        options_ar: selected.map((o) => o.name_ar),
        options_en: selected.map((o) => o.name_en),
        quantity: line.quantity,
        unit_price: unit,
        notes: line.notes || null,
      };
    });

    const subtotal = rows.reduce((s, r) => s + r.unit_price * r.quantity, 0);
    const promo = data.promo && PROMOS[data.promo.toUpperCase()] ? data.promo.toUpperCase() : null;
    const discount = promo ? Math.round(subtotal * PROMOS[promo]!) : 0;
    const delivery_fee = data.orderType === "delivery" ? DELIVERY_FEE : 0;
    const total = Math.max(0, subtotal - discount) + delivery_fee;

    const { data: order, error: oErr } = await supabaseAdmin
      .from("orders")
      .insert({
        branch_id: branch.id,
        order_type: data.orderType,
        customer_name: data.name,
        phone: data.phone,
        area: data.orderType === "delivery" ? data.area : null,
        address: data.orderType === "delivery" ? data.address : null,
        notes: data.notes || null,
        promo_code: promo,
        subtotal,
        delivery_fee,
        discount,
        total,
      })
      .select("id")
      .single();
    if (oErr || !order) throw new Error("Could not place order");

    const { error: liErr } = await supabaseAdmin
      .from("order_items")
      .insert(rows.map((r) => ({ ...r, order_id: order.id })));
    if (liErr) {
      await supabaseAdmin.from("orders").delete().eq("id", order.id);
      throw new Error("Could not place order");
    }
    return { id: order.id };
  });

export const getOrder = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ id: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select(
        "id, order_number, order_type, customer_name, area, address, subtotal, delivery_fee, discount, total, status, created_at, order_items(id, name_ar, name_en, variant_ar, variant_en, options_ar, options_en, quantity, unit_price)",
      )
      .eq("id", data.id)
      .maybeSingle();
    if (error) throw new Error("Could not load order");
    return order;
  });
