-- ============================================================================
-- Phase 6 Security Hardening: durable rate limiting, RLS tightening,
-- coupon access control, storage consistency and supporting indexes.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. Durable rate limiting (survives serverless/multi-instance deploys)
-- ---------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.rate_limits (
  key text PRIMARY KEY,
  count integer NOT NULL DEFAULT 0,
  window_start timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rate_limits_window_idx ON public.rate_limits(window_start);

-- Fixed-window limiter. Returns true when the caller is still within the limit.
CREATE OR REPLACE FUNCTION public.check_rate_limit(p_key text, p_max int, p_window_seconds int)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_count int;
  v_start timestamptz;
BEGIN
  SELECT count, window_start INTO v_count, v_start FROM public.rate_limits WHERE key = p_key;

  IF NOT FOUND THEN
    INSERT INTO public.rate_limits (key, count, window_start) VALUES (p_key, 1, now());
    RETURN true;
  END IF;

  IF v_start < now() - make_interval(secs => p_window_seconds) THEN
    UPDATE public.rate_limits SET count = 1, window_start = now() WHERE key = p_key;
    RETURN true;
  END IF;

  UPDATE public.rate_limits SET count = count + 1 WHERE key = p_key;
  RETURN (v_count + 1) <= p_max;
END;
$$;

-- ---------------------------------------------------------------------------
-- 2. RLS hardening: orders / order_items / payments
--    All writes go through the service-role server functions, so the broad
--    "public can insert" policies are removed (SEC-14).
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can insert orders" ON public.orders;
DROP POLICY IF EXISTS "Public can insert order items" ON public.order_items;
DROP POLICY IF EXISTS "Users can insert payments" ON public.payments;

-- Keep customer/staff read access intact (policies already exist).

-- ---------------------------------------------------------------------------
-- 3. Coupons: stop anonymous enumeration (SEC-9). The storefront reads offers
--    through the getActiveOffers server function instead of the table.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view active coupons" ON public.coupons;

-- ---------------------------------------------------------------------------
-- 4. Storage consistency: the receipts bucket is written by customers and read
--    by staff via public URLs, so it must be public (proof-of-payment images
--    are low-sensitivity). Align it with the rest of the app.
-- ---------------------------------------------------------------------------
UPDATE storage.buckets SET public = true WHERE id = 'payment-receipts';
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('payment-receipts', 'payment-receipts', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public;

DROP POLICY IF EXISTS "Public can view payment receipts" ON storage.objects;
CREATE POLICY "Public can view payment receipts"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'payment-receipts');

-- ---------------------------------------------------------------------------
-- 5. Supporting indexes for admin filtering and analytics
-- ---------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS orders_status_created_idx ON public.orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_created_at_idx ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS order_items_item_idx ON public.order_items(item_id);
CREATE INDEX IF NOT EXISTS product_reviews_product_idx ON public.product_reviews(product_id);
CREATE INDEX IF NOT EXISTS audit_logs_action_idx ON public.audit_logs(action, created_at DESC);
