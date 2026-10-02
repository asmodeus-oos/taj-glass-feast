import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// --- Rate Limiting (In-Memory Sliding Window) ---
const ipHits = new Map<string, number[]>();
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000; // 5 minutes
const MAX_ORDERS_PER_WINDOW = 6;

function checkRateLimit(clientId: string): boolean {
  const now = Date.now();
  const timestamps = ipHits.get(clientId) || [];
  const validTimestamps = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
  if (validTimestamps.length >= MAX_ORDERS_PER_WINDOW) {
    return false;
  }
  validTimestamps.push(now);
  ipHits.set(clientId, validTimestamps);
  return true;
}

// Clean up stale rate-limit keys every 15 minutes
if (typeof setInterval !== "undefined") {
  setInterval(
    () => {
      const now = Date.now();
      for (const [key, timestamps] of ipHits.entries()) {
        const recent = timestamps.filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
        if (recent.length === 0) {
          ipHits.delete(key);
        } else {
          ipHits.set(key, recent);
        }
      }
    },
    15 * 60 * 1000,
  );
}

// Text sanitization: remove HTML/script tags and excessive whitespace
function sanitizeText(input: string | null | undefined, maxLen = 300): string {
  if (!input) return "";
  return input
    .replace(/<[^>]*>?/gm, "")
    .replace(/javascript:/gi, "")
    .trim()
    .slice(0, maxLen);
}

// Egyptian phone validator: Accepts 010..., 011..., 012..., 015... with optional +20 or spaces
const egyptianPhoneRegex = /^(?:\+?20|0)?1[0125][0-9]{8}$/;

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
    phone: z
      .string()
      .trim()
      .transform((val) => val.replace(/[\s-]/g, ""))
      .refine((val) => egyptianPhoneRegex.test(val) || /^\+?[0-9]{9,15}$/.test(val), {
        message: "Invalid phone number format",
      }),
    area: z.string().trim().max(80).optional().default(""),
    address: z.string().trim().max(300).optional().default(""),
    notes: z.string().trim().max(500).optional().default(""),
    promo: z.string().max(20).nullable().optional(),
    paymentMethod: z
      .enum([
        "cod",
        "vodafone_cash",
        "instapay",
        "orange_cash",
        "etisalat_cash",
        "we_pay",
        "card",
        "fawry",
      ])
      .default("cod"),
    scheduledTime: z.string().trim().max(60).optional().default("asap"),
    senderWallet: z.string().trim().max(40).optional(),
    paymentReference: z.string().trim().max(100).optional(),
    receiptUrl: z.string().trim().max(500).optional(),
    idempotencyKey: z.string().max(64).optional(),
    honeypot: z.string().max(100).optional().default(""), // Bot trap
    lines: z.array(lineSchema).min(1).max(40),
  })
  .refine((d) => d.orderType !== "delivery" || (d.area.length > 0 && d.address.length >= 5), {
    message: "Address required for delivery",
  });

const DEFAULT_DELIVERY_FEE = 2500; // 25 EGP
const FALLBACK_PROMOS: Record<string, number> = { TAJ10: 0.1, WELCOME: 0.15 };

export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => orderSchema.parse(data))
  .handler(async ({ data }) => {
    // 1. Bot honeypot check
    if (data.honeypot && data.honeypot.trim().length > 0) {
      // Silently drop bot requests
      return { id: "00000000-0000-0000-0000-000000000000", accessToken: "blocked" };
    }

    // 2. Rate limiting (durable per phone; falls back to in-memory if the RPC
    //    is not available yet).
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // A customer identity is always taken from the verified bearer token.  Do
    // not accept a `userId` supplied by the checkout form: it would allow an
    // attacker to attach an order to another customer's account.
    const { getOptionalAuthenticatedUser } = await import("@/lib/admin.server");
    const authenticatedUser = await getOptionalAuthenticatedUser();
    const rateKey = `order:${data.phone}`;
    let withinLimit = false;
    try {
      const { data: ok } = await (supabaseAdmin as any).rpc("check_rate_limit", {
        p_key: rateKey,
        p_max: 6,
        p_window_seconds: 300,
      });
      withinLimit = Boolean(ok);
    } catch {
      withinLimit = checkRateLimit(data.phone);
    }
    if (!withinLimit) {
      throw new Error("Too many order attempts. Please wait a few minutes before trying again.");
    }

    // 3. Idempotency Check: Prevent duplicate submissions. The key is scoped by
    // normalized phone so two different customers can never collide on the same
    // (global) unique constraint.
    const scopedIdempotencyKey = data.idempotencyKey
      ? `${data.phone}:${data.idempotencyKey}`
      : undefined;

    if (scopedIdempotencyKey) {
      const { data: existingOrder } = await supabaseAdmin
        .from("orders")
        .select("id, access_token")
        .eq("idempotency_key", scopedIdempotencyKey)
        .maybeSingle();

      if (existingOrder) {
        return {
          id: existingOrder.id,
          accessToken: (existingOrder as any).access_token,
        };
      }
    }

    // 4. Branch Verification
    const { data: branch, error: bErr } = await supabaseAdmin
      .from("branches")
      .select("id")
      .eq("slug", data.branchSlug)
      .eq("is_active", true)
      .maybeSingle();
    if (bErr || !branch) throw new Error("Branch not found or currently inactive");

    // 5. Menu Items & Pricing Integrity Check
    const ids = [...new Set(data.lines.map((l) => l.itemId))];
    const { data: items, error: iErr } = await supabaseAdmin
      .from("items")
      .select(
        "id, name_ar, name_en, base_price, is_available, categories!inner(branch_id), item_variants(id, name_ar, name_en, price_delta), option_groups(id, is_required, min_select, max_select, options(id, name_ar, name_en, price_delta))",
      )
      .in("id", ids);
    if (iErr || !items) throw new Error("Could not load menu items");

    const rows = data.lines.map((line) => {
      const item = items.find((i) => i.id === line.itemId);
      if (
        !item ||
        !item.is_available ||
        (item.categories as { branch_id: string }).branch_id !== branch.id
      ) {
        throw new Error("One or more items in your cart are no longer available");
      }
      const variant = line.variantId
        ? item.item_variants.find((v) => v.id === line.variantId)
        : null;
      if (line.variantId && !variant) throw new Error("Invalid size option selected");
      if (!line.variantId && item.item_variants.length > 0) throw new Error("Please select a size");

      const allOptions = item.option_groups.flatMap((g) => g.options);
      const selected = line.optionIds.map((id) => {
        const o = allOptions.find((x) => x.id === id);
        if (!o) throw new Error("Invalid option selected");
        return o;
      });

      for (const g of item.option_groups) {
        const n = g.options.filter((o) => line.optionIds.includes(o.id)).length;
        if (n > g.max_select || n < (g.is_required ? Math.max(1, g.min_select) : g.min_select)) {
          throw new Error("Invalid option quantities selected");
        }
      }

      const unit =
        item.base_price +
        (variant?.price_delta ?? 0) +
        selected.reduce((s, o) => s + o.price_delta, 0);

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
        notes: sanitizeText(line.notes, 200) || null,
      };
    });

    const subtotal = rows.reduce((s, r) => s + r.unit_price * r.quantity, 0);

    // 6. Server-Side Dynamic Coupon Calculation
    let promoCode: string | null = null;
    let discount = 0;

    if (data.promo && data.promo.trim()) {
      const codeUpper = data.promo.trim().toUpperCase();
      try {
        const { data: dbCoupon } = await supabaseAdmin
          .from("coupons" as any)
          .select(
            "code, discount_type, discount_value, min_order_amount, max_discount, is_active, expires_at",
          )
          .eq("code", codeUpper)
          .eq("is_active", true)
          .maybeSingle();

        if (dbCoupon) {
          const coupon = dbCoupon as any;
          const notExpired = !coupon.expires_at || new Date(coupon.expires_at) > new Date();
          const meetsMin = subtotal >= (coupon.min_order_amount || 0);

          if (notExpired && meetsMin) {
            promoCode = coupon.code;
            if (coupon.discount_type === "percentage") {
              const rawDiscount = Math.round((subtotal * coupon.discount_value) / 100);
              discount = coupon.max_discount
                ? Math.min(rawDiscount, coupon.max_discount)
                : rawDiscount;
            } else {
              discount = Math.min(subtotal, coupon.discount_value);
            }
          }
        } else if (FALLBACK_PROMOS[codeUpper]) {
          promoCode = codeUpper;
          discount = Math.round(subtotal * FALLBACK_PROMOS[codeUpper]!);
        }
      } catch {
        if (FALLBACK_PROMOS[codeUpper]) {
          promoCode = codeUpper;
          discount = Math.round(subtotal * FALLBACK_PROMOS[codeUpper]!);
        }
      }
    }

    // 7. Server-Side Dynamic Delivery Fee Calculation
    let delivery_fee = 0;
    if (data.orderType === "delivery") {
      delivery_fee = DEFAULT_DELIVERY_FEE;
      if (data.area) {
        try {
          const { data: zone } = await supabaseAdmin
            .from("delivery_zones" as any)
            .select("delivery_fee")
            .eq("branch_id", branch.id)
            .or(`name_ar.eq.${data.area},name_en.eq.${data.area}`)
            .eq("is_active", true)
            .maybeSingle();

          if (zone && (zone as any).delivery_fee) {
            delivery_fee = (zone as any).delivery_fee;
          }
        } catch {
          // Use default delivery fee if delivery_zones lookup fails
        }
      }
    }

    const total = Math.max(0, subtotal - discount) + delivery_fee;

    // Cryptographic Access Token for Order Tracking
    const { randomBytes } = await import("node:crypto");
    const accessToken = randomBytes(16).toString("hex");

    // 8. Insert Order Record
    const insertPayload: any = {
      branch_id: branch.id,
      user_id: authenticatedUser?.userId ?? null,
      order_type: data.orderType,
      customer_name: sanitizeText(data.name, 80),
      phone: sanitizeText(data.phone, 20),
      area: data.orderType === "delivery" ? sanitizeText(data.area, 80) : null,
      address: data.orderType === "delivery" ? sanitizeText(data.address, 300) : null,
      notes: sanitizeText(data.notes, 500) || null,
      promo_code: promoCode,
      subtotal,
      delivery_fee,
      discount,
      total,
      access_token: accessToken,
      payment_method: data.paymentMethod,
      payment_status: data.paymentMethod === "cod" ? "unpaid" : "pending_verification",
      scheduled_time: sanitizeText(data.scheduledTime, 60) || null,
      sender_wallet: sanitizeText(data.senderWallet, 40) || null,
      payment_reference: sanitizeText(data.paymentReference, 100) || null,
      receipt_url: sanitizeText(data.receiptUrl, 500) || null,
    };

    if (scopedIdempotencyKey) {
      insertPayload.idempotency_key = scopedIdempotencyKey;
    }

    const { data: order, error: oErr } = await supabaseAdmin
      .from("orders")
      .insert(insertPayload)
      .select("id, access_token")
      .single();

    if (oErr || !order) {
      // A concurrent duplicate submit can lose the race on the unique key; in
      // that case return the already-created order instead of failing.
      if (oErr && (oErr as { code?: string }).code === "23505" && scopedIdempotencyKey) {
        const { data: existingOrder } = await supabaseAdmin
          .from("orders")
          .select("id, access_token")
          .eq("idempotency_key", scopedIdempotencyKey)
          .maybeSingle();
        if (existingOrder) {
          return {
            id: existingOrder.id,
            accessToken: (existingOrder as any).access_token,
          };
        }
      }
      console.error("[Orders] Failed to insert order:", oErr);
      throw new Error("Could not place order. Please try again.");
    }

    // 9. Insert Line Items
    const { error: liErr } = await supabaseAdmin
      .from("order_items")
      .insert(rows.map((r) => ({ ...r, order_id: order.id })));

    if (liErr) {
      console.error("[Orders] Failed to insert items, rolling back order:", liErr);
      await supabaseAdmin.from("orders").delete().eq("id", order.id);
      throw new Error("Could not finalize order items. Please try again.");
    }

    // 9.5 Record payment attempt in payments table
    if (data.paymentMethod !== "cod") {
      try {
        await supabaseAdmin.from("payments").insert({
          order_id: order.id,
          method: data.paymentMethod,
          status: "pending",
          amount: total,
          currency: "EGP",
          sender_wallet: sanitizeText(data.senderWallet, 40) || null,
          reference: sanitizeText(data.paymentReference, 100) || null,
          proof_url: sanitizeText(data.receiptUrl, 500) || null,
        });
      } catch (payErr) {
        console.error("[Orders] Non-fatal error creating payment row:", payErr);
      }
    }

    // 10. Increment Coupon Used Count
    if (promoCode) {
      try {
        await (supabaseAdmin as any).rpc("increment_coupon_usage", { coupon_code: promoCode });
      } catch {
        // Non-critical
      }
    }

    return { id: order.id, accessToken: (order as any).access_token || accessToken };
  });

export const getOrder = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z
      .object({
        id: z.string().uuid(),
        token: z.string().optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .select(
        "id, order_number, order_type, customer_name, area, address, phone, subtotal, delivery_fee, discount, total, status, created_at, access_token, payment_method, payment_status, scheduled_time, receipt_url, sender_wallet, payment_reference, order_items(id, item_id, name_ar, name_en, variant_ar, variant_en, options_ar, options_en, quantity, unit_price), payments(id, method, status, amount, reference, proof_url, created_at)",
      )
      .eq("id", data.id)
      .maybeSingle();

    if (error || !order) throw new Error("Order not found");

    const typedOrder = order as any;
    const hasValidToken = Boolean(data.token && data.token === typedOrder.access_token);

    // If caller does not provide matching access token, mask sensitive customer PII
    if (!hasValidToken) {
      return {
        ...typedOrder,
        customer_name: typedOrder.customer_name
          ? typedOrder.customer_name.slice(0, 2) + "***"
          : "***",
        phone: typedOrder.phone
          ? typedOrder.phone.slice(0, 3) + "****" + typedOrder.phone.slice(-2)
          : "***",
        address: typedOrder.address ? typedOrder.address.slice(0, 4) + "***" : "***",
        access_token: undefined, // Never leak token
      };
    }

    return typedOrder;
  });

export const validateCoupon = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        code: z.string().trim().min(1).max(30),
        subtotal: z.number().int().nonnegative(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const codeUpper = data.code.trim().toUpperCase();

    try {
      const { data: dbCoupon } = await supabaseAdmin
        .from("coupons" as any)
        .select(
          "code, discount_type, discount_value, min_order_amount, max_discount, is_active, expires_at",
        )
        .eq("code", codeUpper)
        .eq("is_active", true)
        .maybeSingle();

      if (dbCoupon) {
        const coupon = dbCoupon as any;
        if (coupon.expires_at && new Date(coupon.expires_at) <= new Date()) {
          return { valid: false, message: "Coupon has expired" };
        }
        if (data.subtotal < (coupon.min_order_amount || 0)) {
          return {
            valid: false,
            message: `Minimum order amount of ${Math.round((coupon.min_order_amount || 0) / 100)} EGP required`,
          };
        }

        let discount = 0;
        if (coupon.discount_type === "percentage") {
          const raw = Math.round((data.subtotal * coupon.discount_value) / 100);
          discount = coupon.max_discount ? Math.min(raw, coupon.max_discount) : raw;
        } else {
          discount = Math.min(data.subtotal, coupon.discount_value);
        }

        return {
          valid: true,
          code: coupon.code,
          discount,
          discountType: coupon.discount_type,
          discountValue: coupon.discount_value,
        };
      }
    } catch {
      // fallback
    }

    if (FALLBACK_PROMOS[codeUpper]) {
      const rate = FALLBACK_PROMOS[codeUpper]!;
      const discount = Math.round(data.subtotal * rate);
      return {
        valid: true,
        code: codeUpper,
        discount,
        discountType: "percentage",
        discountValue: Math.round(rate * 100),
      };
    }

    return { valid: false, message: "Invalid promo code" };
  });

export const getDeliveryZones = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z
      .object({
        branchSlug: z.string().min(1),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: branch } = await supabaseAdmin
      .from("branches")
      .select("id")
      .eq("slug", data.branchSlug)
      .maybeSingle();

    if (!branch) return [];

    const { data: zones } = await supabaseAdmin
      .from("delivery_zones" as any)
      .select("id, name_ar, name_en, delivery_fee, is_active, sort_order")
      .eq("branch_id", branch.id)
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    return (zones as any[]) || [];
  });

export const getPaymentSettings = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: settings } = await supabaseAdmin
    .from("app_settings" as any)
    .select("key, value")
    .in("key", ["payment_methods", "vodafone_cash_number", "instapay_handle"]);

  const map = new Map((settings || []).map((s: any) => [s.key, s.value]));

  return {
    paymentMethods: map.get("payment_methods") || {
      cod: true,
      vodafone_cash: true,
      instapay: true,
      orange_cash: true,
      etisalat_cash: true,
      we_pay: true,
      card: true,
      fawry: false,
    },
    vodafoneCashNumber: map.get("vodafone_cash_number") || "01023456789",
    instapayHandle: map.get("instapay_handle") || "tajmahal@instapay",
  };
});

// --- Public active offers (sanitized; the coupons table is not public) ---
export const getActiveOffers = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("coupons" as any)
    .select("code, discount_type, discount_value, min_order_amount, max_discount, expires_at")
    .eq("is_active", true)
    .order("discount_value", { ascending: false });

  if (error) return [];
  const now = Date.now();
  return (
    ((data ?? []) as any[])
      // Only fields the storefront needs; never expose redemption internals.
      .filter((c) => !c.expires_at || new Date(c.expires_at).getTime() > now)
      .filter((c) => Number(c.discount_value) > 0)
      .map((c) => ({
        code: c.code,
        discount_type: c.discount_type,
        discount_value: c.discount_value,
        min_order_amount: c.min_order_amount || 0,
        max_discount: c.max_discount ?? null,
      }))
  );
});

// --- Customer order history (authenticated, own orders only) ---
export const getOrderHistory = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        branchSlug: z.string().max(80).optional(),
        limit: z.number().int().min(1).max(50).default(20),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { getAuthenticatedUser } = await import("@/lib/admin.server");
    const { userId } = await getAuthenticatedUser();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let query = supabaseAdmin
      .from("orders")
      .select(
        "id, order_number, order_type, status, payment_status, total, created_at, order_items(item_id, name_ar, name_en, quantity, unit_price)",
      ) as any;
    query = query.eq("user_id", userId).order("created_at", { ascending: false }).limit(data.limit);

    if (data.branchSlug) {
      const { data: branch } = await supabaseAdmin
        .from("branches")
        .select("id")
        .eq("slug", data.branchSlug)
        .maybeSingle();
      if (branch) query = query.eq("branch_id", branch.id);
    }

    const { data: orders, error } = await query;
    if (error) {
      console.error("[Orders] Failed to load history:", error);
      throw new Error("Could not load your orders");
    }

    return orders || [];
  });

// --- Public item lookup by ids (favorites / reorder enrichment) ---
export const getItemsByIds = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ ids: z.array(z.string().uuid()).min(1).max(60) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: items, error } = await supabaseAdmin
      .from("items")
      .select(
        "id, category_id, name_ar, name_en, description_ar, description_en, base_price, image_url, is_available, tags, calories, sort_order, item_variants ( id, item_id, name_ar, name_en, price_delta, is_default, sort_order ), option_groups ( id, item_id, name_ar, name_en, is_required, min_select, max_select, sort_order, options ( id, group_id, name_ar, name_en, price_delta, sort_order ) )",
      )
      .in("id", data.ids)
      .order("sort_order", { ascending: true });

    if (error) throw new Error("Could not load items");
    return items || [];
  });
