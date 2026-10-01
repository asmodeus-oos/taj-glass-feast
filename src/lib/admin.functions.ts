import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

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
    await getAuthenticatedStaffUser();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin
      .from("orders")
      .update({ status: data.status })
      .eq("id", data.orderId);

    if (error) {
      console.error("[Admin] Error updating order status:", error);
      throw new Error("Failed to update order status");
    }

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
    await getAuthenticatedStaffUser();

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
    await getAuthenticatedStaffUser();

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
    await getAuthenticatedStaffUser();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin
      .from("delivery_zones" as any)
      .update({ delivery_fee: data.deliveryFee })
      .eq("id", data.zoneId);

    if (error) throw new Error("Failed to update delivery fee");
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
    await getAuthenticatedStaffUser();

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { error } = await supabaseAdmin
      .from("items")
      .update({ is_available: data.isAvailable })
      .eq("id", data.itemId);

    if (error) throw new Error("Failed to toggle item availability");
    return { success: true };
  });
