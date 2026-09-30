-- ============================================================================
-- Phase 4: Egyptian Payments, Realtime Subscriptions, and Order Extensions
-- ============================================================================

-- 1. Ensure realtime publication includes orders and payments
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'orders'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables 
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'payments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.payments;
  END IF;
END $$;

-- 2. Add extra tracking columns to orders
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS scheduled_time text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS receipt_url text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS sender_wallet text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_reference text;

-- 3. Seed default New Damietta delivery zones if empty
INSERT INTO public.delivery_zones (branch_id, name_ar, name_en, delivery_fee, is_active, sort_order)
SELECT 
  b.id,
  z.name_ar,
  z.name_en,
  z.delivery_fee,
  true,
  z.sort_order
FROM public.branches b
CROSS JOIN (
  VALUES 
    ('الحي الأول', 'District 1', 2000, 1),
    ('الحي الثاني', 'District 2', 2000, 2),
    ('الحي الثالث', 'District 3', 2500, 3),
    ('الحي الرابع', 'District 4', 2500, 4),
    ('الحي الخامس', 'District 5', 3000, 5),
    ('الحي السادس', 'District 6', 3000, 6),
    ('المنطقة المركزية', 'Central Area', 2000, 7),
    ('منطقة الشاليهات', 'Chalets Area', 3500, 8),
    ('الجامعة', 'University Area', 2500, 9)
) AS z(name_ar, name_en, delivery_fee, sort_order)
WHERE b.is_active = true
ON CONFLICT DO NOTHING;
