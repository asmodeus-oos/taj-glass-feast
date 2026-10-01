import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

type SupabaseAdmin = typeof import("@/integrations/supabase/client.server").supabaseAdmin;

/** Best-effort audit logging; never blocks the sensitive action itself. */
async function logAudit(
  supabaseAdmin: SupabaseAdmin,
  entry: {
    userId: string;
    action: string;
    entityType: string;
    entityId?: string;
    before?: unknown;
    after?: unknown;
  },
) {
  try {
    await supabaseAdmin.from("audit_logs" as any).insert({
      user_id: entry.userId,
      action: entry.action,
      entity_type: entry.entityType,
      entity_id: entry.entityId ?? null,
      before_state: entry.before ?? null,
      after_state: entry.after ?? null,
      created_at: new Date().toISOString(),
    });
  } catch {
    /* non-critical */
  }
}

export const getAdminOrders = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z
      .object({
        status: z.string().optional(),
        paymentStatus: z.string().optional(),
        limit: z.number().int().min(1).max(100).default(50),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { getAuthenticatedStaffUser } = await import("@/lib/admin.server");
    await getAuthenticatedStaffUser();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let query = supabaseAdmin
      .from("orders")
      .select(
        "id, order_number, order_type, customer_name, phone, area, address, notes, subtotal, delivery_fee, discount, total, status, created_at, payment_method, payment_status, scheduled_time, receipt_url, sender_wallet, payment_reference, order_items(id, name_ar, name_en, variant_ar, variant_en, options_ar, options_en, quantity, unit_price, notes), payments(id, method, status, amount, sender_wallet, reference, proof_url, created_at)",
      )
      .order("created_at", { ascending: false })
      .limit(data.limit);

    if (data.status && data.status !== "all") {
      query = query.eq("status", data.status);
    }
    if (data.paymentStatus && data.paymentStatus !== "all") {
      query = query.eq("payment_status", data.paymentStatus);
    }

    const { data: orders, error } = await query;
    if (error) {
      console.error("[Admin] Failed to fetch orders:", error);
      throw new Error("Could not load orders");
    }

    return orders || [];
  });

export const updateOrderStatus = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        orderId: z.string().uuid(),
        status: z.enum([
          "received",
          "confirmed",
          "preparing",
          "out_for_delivery",
          "delivered",
          "cancelled",
        ]),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { getAuthenticatedStaffUser } = await import("@/lib/admin.server");
    const { userId } = await getAuthenticatedStaffUser();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: before } = await supabaseAdmin
      .from("orders")
      .select("status")
      .eq("id", data.orderId)
      .maybeSingle();

    const { error } = await supabaseAdmin
      .from("orders")
      .update({ status: data.status })
      .eq("id", data.orderId);

    if (error) {
      console.error("[Admin] Error updating order status:", error);
      throw new Error("Failed to update order status");
    }

    await logAudit(supabaseAdmin, {
      userId,
      action: "update_order_status",
      entityType: "order",
      entityId: data.orderId,
      before,
      after: { status: data.status },
    });

    return { success: true };
  });

export const verifyOrderPayment = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        orderId: z.string().uuid(),
        verified: z.boolean(),
        notes: z.string().max(200).optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { getAuthenticatedStaffUser } = await import("@/lib/admin.server");
    const { userId } = await getAuthenticatedStaffUser();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const newPaymentStatus = data.verified ? "paid" : "failed";
    const paymentTableStatus = data.verified ? "verified" : "rejected";

    // Update order
    const orderUpdate: any = {
      payment_status: newPaymentStatus,
    };
    if (data.verified) {
      orderUpdate.status = "confirmed";
    }

    const { error: oErr } = await supabaseAdmin
      .from("orders")
      .update(orderUpdate)
      .eq("id", data.orderId);

    if (oErr) {
      console.error("[Admin] Error updating order payment status:", oErr);
      throw new Error("Failed to update order payment status");
    }

    // Update payments table record
    await supabaseAdmin
      .from("payments")
      .update({
        status: paymentTableStatus,
        verified_at: data.verified ? new Date().toISOString() : null,
        notes: data.notes || null,
      })
      .eq("order_id", data.orderId);

    await logAudit(supabaseAdmin, {
      userId,
      action: "verify_payment",
      entityType: "order",
      entityId: data.orderId,
      before: { paymentStatus: null },
      after: {
        paymentStatus: newPaymentStatus,
        verified: data.verified,
        notes: data.notes || null,
      },
    });

    return { success: true, paymentStatus: newPaymentStatus };
  });

export const getAdminSettings = createServerFn({ method: "GET" }).handler(async () => {
  const { getAuthenticatedStaffUser } = await import("@/lib/admin.server");
  await getAuthenticatedStaffUser();

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const [settingsRes, zonesRes, itemsRes] = await Promise.all([
    supabaseAdmin.from("app_settings" as any).select("key, value"),
    supabaseAdmin
      .from("delivery_zones" as any)
      .select("*")
      .order("sort_order"),
    supabaseAdmin
      .from("items")
      .select("id, name_ar, name_en, base_price, is_available")
      .order("name_en"),
  ]);

  const map = new Map((settingsRes.data || []).map((s: any) => [s.key, s.value]));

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
    deliveryZones: zonesRes.data || [],
    items: itemsRes.data || [],
  };
});

export const updatePaymentConfig = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        paymentMethods: z.record(z.string(), z.boolean()),
        vodafoneCashNumber: z.string().min(5).max(30),
        instapayHandle: z.string().min(3).max(60),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { getAuthenticatedStaffUser } = await import("@/lib/admin.server");
    const { userId } = await getAuthenticatedStaffUser();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    await Promise.all([
      supabaseAdmin.from("app_settings" as any).upsert({
        key: "payment_methods",
        value: data.paymentMethods,
        description: "Enabled payment gateways and manual wallets",
        updated_at: new Date().toISOString(),
      }),
      supabaseAdmin.from("app_settings" as any).upsert({
        key: "vodafone_cash_number",
        value: data.vodafoneCashNumber,
        description: "Vodafone Cash receiver wallet number",
        updated_at: new Date().toISOString(),
      }),
      supabaseAdmin.from("app_settings" as any).upsert({
        key: "instapay_handle",
        value: data.instapayHandle,
        description: "InstaPay IPA / address identifier",
        updated_at: new Date().toISOString(),
      }),
    ]);

    await logAudit(supabaseAdmin, {
      userId,
      action: "update_payment_config",
      entityType: "settings",
      after: {
        paymentMethods: data.paymentMethods,
        vodafoneCashNumber: data.vodafoneCashNumber,
        instapayHandle: data.instapayHandle,
      },
    });

    return { success: true };
  });

export const updateZoneFee = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        zoneId: z.string().uuid(),
        deliveryFee: z.number().int().min(0).max(50000),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { getAuthenticatedStaffUser } = await import("@/lib/admin.server");
    const { userId } = await getAuthenticatedStaffUser();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin
      .from("delivery_zones" as any)
      .update({ delivery_fee: data.deliveryFee })
      .eq("id", data.zoneId);

    if (error) throw new Error("Failed to update delivery fee");

    await logAudit(supabaseAdmin, {
      userId,
      action: "update_zone_fee",
      entityType: "delivery_zone",
      entityId: data.zoneId,
      after: { deliveryFee: data.deliveryFee },
    });

    return { success: true };
  });

export const toggleItemAvailability = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        itemId: z.string().uuid(),
        isAvailable: z.boolean(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { getAuthenticatedStaffUser } = await import("@/lib/admin.server");
    const { userId } = await getAuthenticatedStaffUser();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin
      .from("items")
      .update({ is_available: data.isAvailable })
      .eq("id", data.itemId);

    if (error) throw new Error("Failed to toggle item availability");

    await logAudit(supabaseAdmin, {
      userId,
      action: "toggle_item_availability",
      entityType: "item",
      entityId: data.itemId,
      after: { isAvailable: data.isAvailable },
    });

    return { success: true };
  });

// --- Opening hours -----------------------------------------------------------
export const updateBranchHours = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        branchId: z.string().uuid(),
        workingHours: z.record(z.string(), z.tuple([z.string(), z.string()])),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { getAuthenticatedStaffUser } = await import("@/lib/admin.server");
    const { userId } = await getAuthenticatedStaffUser();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin
      .from("branches")
      .update({ working_hours: data.workingHours, updated_at: new Date().toISOString() } as any)
      .eq("id", data.branchId);

    if (error) throw new Error("Failed to update opening hours");

    await logAudit(supabaseAdmin, {
      userId,
      action: "update_branch_hours",
      entityType: "branch",
      entityId: data.branchId,
      after: { workingHours: data.workingHours },
    });

    return { success: true };
  });

export const getBranchesForAdmin = createServerFn({ method: "GET" }).handler(async () => {
  const { getAuthenticatedStaffUser } = await import("@/lib/admin.server");
  await getAuthenticatedStaffUser();

  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin
    .from("branches")
    .select("id, slug, name_ar, name_en, phone, address_ar, address_en, working_hours, is_active")
    .order("name_en");

  return data || [];
});

// --- Analytics ---------------------------------------------------------------
export const getAdminAnalytics = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z.object({ days: z.number().int().min(1).max(90).default(14) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { getAuthenticatedStaffUser } = await import("@/lib/admin.server");
    await getAuthenticatedStaffUser();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const since = new Date();
    since.setDate(since.getDate() - (data.days - 1));
    since.setHours(0, 0, 0, 0);

    const { data: orders, error } = await supabaseAdmin
      .from("orders")
      .select("id, total, status, created_at, order_items(name_ar, name_en, quantity, unit_price)")
      .gte("created_at", since.toISOString())
      .neq("status", "cancelled");

    if (error) {
      console.error("[Admin] Analytics query failed:", error);
      throw new Error("Could not load analytics");
    }

    const list = (orders ?? []) as any[];

    // Daily buckets (last N days, including empty days).
    const byDay: { date: string; revenue: number; orders: number }[] = [];
    const dayIndex = new Map<string, number>();
    for (let i = data.days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dayIndex.set(key, byDay.length);
      byDay.push({ date: key, revenue: 0, orders: 0 });
    }

    // Top items accumulator.
    const topMap = new Map<string, { name: string; qty: number; revenue: number }>();

    let revenue = 0;
    for (const o of list) {
      revenue += o.total || 0;
      const key = new Date(o.created_at).toISOString().slice(0, 10);
      const idx = dayIndex.get(key);
      if (idx !== undefined) {
        byDay[idx]!.revenue += o.total || 0;
        byDay[idx]!.orders += 1;
      }
      for (const li of o.order_items ?? []) {
        const name = li.name_en || li.name_ar || "Item";
        const entry = topMap.get(name) ?? { name, qty: 0, revenue: 0 };
        entry.qty += li.quantity || 0;
        entry.revenue += (li.quantity || 0) * (li.unit_price || 0);
        topMap.set(name, entry);
      }
    }

    const orderCount = list.length;
    const avgOrderValue = orderCount > 0 ? Math.round(revenue / orderCount) : 0;
    const topItems = [...topMap.values()].sort((a, b) => b.qty - a.qty).slice(0, 8);

    return { byDay, orderCount, revenue, avgOrderValue, topItems };
  });
