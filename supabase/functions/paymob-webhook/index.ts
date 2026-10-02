// Supabase Edge Function: paymob-webhook
// Secure server-side webhook verifying Paymob HMAC SHA-512 signatures
// Marks orders as 'paid' ONLY after cryptographically valid notifications

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

async function computeHmacSha512(message: string, secret: string): Promise<string> {
  const encoder = new TextEncoder();
  const keyData = encoder.encode(secret);
  const msgData = encoder.encode(message);

  const key = await crypto.subtle.importKey(
    "raw",
    keyData,
    { name: "HMAC", hash: "SHA-512" },
    false,
    ["sign"],
  );

  const signature = await crypto.subtle.sign("HMAC", key, msgData);
  const hashArray = Array.from(new Uint8Array(signature));
  return hashArray.map((b) => b.toString(16).padStart(2, "0")).join("");
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const hmacSecret = Deno.env.get("PAYMOB_HMAC_SECRET");

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const url = new URL(req.url);
    const receivedHmac = url.searchParams.get("hmac");

    const payload = await req.json();
    const obj = payload.obj || payload;

    // 1. Verify HMAC — fail closed if the secret is not configured or the
    //    signature is missing/invalid. Never trust an unverified webhook.
    if (!hmacSecret) {
      console.error("[Paymob Webhook] PAYMOB_HMAC_SECRET is not configured — rejecting.");
      return new Response(JSON.stringify({ error: "Webhook not configured" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
    if (!receivedHmac) {
      return new Response(JSON.stringify({ error: "Missing signature" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const concatenated = [
      obj.amount_cents,
      obj.created_at,
      obj.currency,
      obj.error_occured,
      obj.has_parent_transaction,
      obj.id,
      obj.integration_id,
      obj.is_3d_secure,
      obj.is_auth,
      obj.is_capture,
      obj.is_refunded,
      obj.is_standalone_payment,
      obj.is_voided,
      obj.order?.id,
      obj.owner,
      obj.pending,
      obj.source_data?.pan,
      obj.source_data?.sub_type,
      obj.source_data?.type,
      obj.success,
    ].join("");

    const calculatedHmac = await computeHmacSha512(concatenated, hmacSecret);

    if (calculatedHmac.toLowerCase() !== receivedHmac.toLowerCase()) {
      console.error("[Paymob Webhook] HMAC mismatch!");
      return new Response(JSON.stringify({ error: "Invalid signature" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const isSuccess = Boolean(obj.success === true || obj.success === "true");
    const merchantOrderId = obj.order?.merchant_order_id || "";
    const orderUuid = merchantOrderId.split("_")[0]; // extract base UUID
    const transactionId = String(obj.id);

    if (!orderUuid) {
      return new Response(JSON.stringify({ received: true, note: "No merchant order id found" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. Fetch existing order to check idempotency
    const { data: order } = await supabase
      .from("orders")
      .select("id, payment_status")
      .eq("id", orderUuid)
      .maybeSingle();

    if (!order) {
      return new Response(JSON.stringify({ received: true, note: "Order not found" }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 3. Idempotent update
    if (isSuccess) {
      if (order.payment_status !== "paid") {
        await supabase
          .from("orders")
          .update({
            payment_status: "paid",
            status: "confirmed", // Automatically move order to confirmed once paid
          })
          .eq("id", orderUuid);

        await supabase.from("payments").insert({
          order_id: orderUuid,
          method: obj.source_data?.type === "wallet" ? "vodafone_cash" : "card",
          status: "verified",
          amount: obj.amount_cents,
          currency: obj.currency || "EGP",
          reference: transactionId,
          raw_payload: obj,
        });
      }
    } else {
      // Payment Failed or Cancelled
      await supabase
        .from("orders")
        .update({
          payment_status: "failed",
        })
        .eq("id", orderUuid);

      await supabase.from("payments").insert({
        order_id: orderUuid,
        method: obj.source_data?.type === "wallet" ? "vodafone_cash" : "card",
        status: "failed",
        amount: obj.amount_cents,
        currency: obj.currency || "EGP",
        reference: transactionId,
        raw_payload: obj,
      });
    }

    return new Response(JSON.stringify({ success: true, processed: true }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err: any) {
    console.error("[Paymob Webhook Error]", err);
    return new Response(JSON.stringify({ error: err.message }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
