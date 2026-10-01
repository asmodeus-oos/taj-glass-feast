import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

// ---------------------------------------------------------------------------
// Reviews: public read + authenticated submit (own, delivered orders only).
// Uses the service-role client but enforces ownership + status server-side.
// ---------------------------------------------------------------------------

export const getItemReviews = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        itemId: z.string().uuid(),
        limit: z.number().int().min(1).max(50).default(10),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: rows, error } = await supabaseAdmin
      .from("product_reviews" as any)
      .select("id, rating, comment, customer_name, created_at")
      .eq("product_id", data.itemId)
      .order("created_at", { ascending: false })
      .limit(data.limit);

    if (error) {
      console.error("[Reviews] Failed to load:", error);
      return { reviews: [], summary: { average: 0, count: 0 } };
    }

    const list = (rows ?? []) as any[];
    const count = list.length;
    const average =
      count > 0 ? Math.round((list.reduce((s, r) => s + (r.rating || 0), 0) / count) * 10) / 10 : 0;

    return {
      reviews: list.map((r) => ({
        id: r.id,
        rating: r.rating,
        comment: r.comment as string | null,
        customerName: r.customer_name as string,
        createdAt: r.created_at as string,
      })),
      summary: { average, count },
    };
  });

export const submitReview = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        orderId: z.string().uuid(),
        itemId: z.string().uuid(),
        rating: z.number().int().min(1).max(5),
        comment: z.string().trim().max(500).optional().default(""),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { getAuthenticatedUser } = await import("@/lib/admin.server");
    const { userId } = await getAuthenticatedUser();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Verify the order belongs to the caller, is delivered, and contains the item.
    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("id, user_id, status, customer_name")
      .eq("id", data.orderId)
      .maybeSingle();

    if (!order || (order as any).user_id !== userId) {
      throw new Error("You can only review your own delivered orders");
    }
    if ((order as any).status !== "delivered") {
      throw new Error("You can review this order once it has been delivered");
    }

    const { data: line } = await supabaseAdmin
      .from("order_items")
      .select("id")
      .eq("order_id", data.orderId)
      .eq("item_id", data.itemId)
      .maybeSingle();
    if (!line) throw new Error("That item is not part of this order");

    const sanitized = data.comment
      .replace(/<[^>]*>?/gm, "")
      .replace(/javascript:/gi, "")
      .trim();

    const { error } = await supabaseAdmin.from("product_reviews" as any).upsert(
      {
        product_id: data.itemId,
        order_id: data.orderId,
        user_id: userId,
        rating: data.rating,
        comment: sanitized || null,
        customer_name: (order as any).customer_name || "Customer",
      },
      { onConflict: "product_id,order_id" },
    );

    if (error) {
      console.error("[Reviews] Submit failed:", error);
      throw new Error("Could not save your review");
    }

    return { success: true };
  });

export const getMyReviewsForOrder = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => z.object({ orderId: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const { getAuthenticatedUser } = await import("@/lib/admin.server");
    const { userId } = await getAuthenticatedUser();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: rows } = await supabaseAdmin
      .from("product_reviews" as any)
      .select("product_id, rating, comment")
      .eq("order_id", data.orderId)
      .eq("user_id", userId);

    return (rows ?? []) as any[];
  });
