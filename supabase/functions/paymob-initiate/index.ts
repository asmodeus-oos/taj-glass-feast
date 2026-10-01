// Supabase Edge Function: paymob-initiate
// Initiates an Egyptian payment transaction via Paymob (Cards, Mobile Wallets, Fawry)

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface InitiateRequest {
  orderId: string;
  paymentMethod: "card" | "wallet" | "fawry";
  walletPhone?: string;
  returnUrl?: string;
  orderAccessToken?: string;
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseServiceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const paymobApiKey = Deno.env.get("PAYMOB_API_KEY");
    const cardIntegrationId = Deno.env.get("PAYMOB_INTEGRATION_ID_CARD");
    const walletIntegrationId = Deno.env.get("PAYMOB_INTEGRATION_ID_WALLET");
    const iframeId = Deno.env.get("PAYMOB_IFRAME_ID") || "778899";

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const body: InitiateRequest = await req.json();
    const { orderId, paymentMethod, walletPhone, orderAccessToken } = body;

    if (!orderId) {
      return new Response(JSON.stringify({ error: "Missing orderId" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 1. Fetch order details from database
    const { data: order, error: orderErr } = await supabase
      .from("orders")
      .select("id, order_number, total, customer_name, phone, access_token")
      .eq("id", orderId)
      .single();

    if (orderErr || !order) {
      return new Response(JSON.stringify({ error: "Order not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // 2. Require the order's access token so only the customer (or staff) can
    //    initiate payment for their own order.
    if (!orderAccessToken || orderAccessToken !== (order as any).access_token) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Check for required Paymob credentials
    if (!paymobApiKey || !cardIntegrationId) {
      return new Response(
        JSON.stringify({
          error: "PAYMOB_NOT_CONFIGURED",
          message:
            "Paymob payment gateway credentials (PAYMOB_API_KEY and PAYMOB_INTEGRATION_ID_CARD) are not configured in environment.",
        }),
        {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        },
      );
    }

    // 2. Step 1: Authentication Request
    const authRes = await fetch("https://accept.paymob.com/api/auth/tokens", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ api_key: paymobApiKey }),
    });
    const authData = await authRes.json();
    const authToken = authData.token;

    // 3. Step 2: Order Registration
    const orderRes = await fetch("https://accept.paymob.com/api/ecommerce/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        auth_token: authToken,
        delivery_needed: false,
        amount_cents: order.total, // In Egyptian Piastres (1 EGP = 100 Piastres)
        currency: "EGP",
        merchant_order_id: `${order.id}_${Date.now()}`,
      }),
    });
    const paymobOrder = await orderRes.json();

    // 4. Step 3: Payment Key Request
    const integrationId = paymentMethod === "wallet" ? walletIntegrationId : cardIntegrationId;

    const [firstName, ...lastParts] = (order.customer_name || "Customer").split(" ");
    const lastName = lastParts.join(" ") || "Valued";

    const keyRes = await fetch("https://accept.paymob.com/api/acceptance/payment_keys", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        auth_token: authToken,
        amount_cents: order.total,
        expiration: 3600,
        order_id: paymobOrder.id,
        billing_data: {
          apartment: "NA",
          email: "customer@tajrestaurant.com",
          floor: "NA",
          first_name: firstName,
          street: "New Damietta",
          building: "NA",
          phone_number: order.phone || "+201000000000",
          shipping_method: "PKG",
          postal_code: "34517",
          city: "New Damietta",
          country: "EGY",
          last_name: lastName,
          state: "Damietta",
        },
        currency: "EGP",
        integration_id: Number(integrationId),
      }),
    });
    const keyData = await keyRes.json();
    const paymentKey = keyData.token;

    // 5. Build Redirect / Iframe URL
    let checkoutUrl = `https://accept.paymob.com/api/acceptance/iframes/${iframeId}?payment_token=${paymentKey}`;

    // If mobile wallet, request redirection payment URL
    if (paymentMethod === "wallet") {
      const walletRes = await fetch("https://accept.paymob.com/api/acceptance/payments/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          source: {
            identifier: walletPhone || order.phone,
            subtype: "WALLET",
          },
          payment_token: paymentKey,
        }),
      });
      const walletData = await walletRes.json();
      if (walletData.redirect_url) {
        checkoutUrl = walletData.redirect_url;
      }
    }

    // 6. Record payment attempt in payments table
    await supabase.from("payments").insert({
      order_id: order.id,
      method: paymentMethod === "wallet" ? "vodafone_cash" : "card",
      status: "pending",
      amount: order.total,
      currency: "EGP",
      raw_payload: {
        paymob_order_id: paymobOrder.id,
        payment_token_prefix: paymentKey.slice(0, 10),
      },
    });

    return new Response(
      JSON.stringify({
        success: true,
        checkoutUrl,
        orderId: order.id,
        amountCents: order.total,
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message || "Failed to initiate Paymob payment" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      },
    );
  }
});
