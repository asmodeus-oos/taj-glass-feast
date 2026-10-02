import { queryOptions } from "@tanstack/react-query";

import { getActiveOffers } from "@/lib/orders.functions";

export type Offer = {
  code: string;
  discount_type: "percentage" | "fixed";
  discount_value: number;
  min_order_amount: number;
  max_discount: number | null;
};

/**
 * Reads offers through the `getActiveOffers` server function rather than the
 * `coupons` table directly. The anon SELECT policy on `coupons` was dropped in
 * migration 20261002000000_phase6_security_hardening.sql (SEC-9) to stop
 * anonymous enumeration of promo codes, so a client-side read returns empty.
 */
async function fetchOffers(): Promise<Offer[]> {
  try {
    return (await getActiveOffers()) as Offer[];
  } catch {
    return [];
  }
}

export const offersQuery = () =>
  queryOptions({
    queryKey: ["offers"],
    queryFn: fetchOffers,
    staleTime: 5 * 60_000,
  });
