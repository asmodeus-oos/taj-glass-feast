import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";

export type Offer = {
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_discount: number | null;
};

async function fetchOffers(): Promise<Offer[]> {
  const { data, error } = await supabase
    .from("coupons" as any)
    .select("code, discount_type, discount_value, min_order_amount, max_discount")
    .eq("is_active", true)
    .order("discount_value", { ascending: false });
  if (error) return [];
  return ((data ?? []) as unknown as Offer[]).filter((c) => c.discount_value > 0);
}

export const offersQuery = () =>
  queryOptions({
    queryKey: ["offers"],
    queryFn: fetchOffers,
    staleTime: 5 * 60_000,
  });
