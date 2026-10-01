-- ============================================================================
-- Phase 1 Storage Hardening: Storage Buckets & Policies
-- ============================================================================

-- Ensure buckets exist
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('menu-images', 'menu-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp', 'image/avif']),
  ('payment-receipts', 'payment-receipts', false, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- RLS on storage.objects for menu-images
DROP POLICY IF EXISTS "Public can view menu images" ON storage.objects;
CREATE POLICY "Public can view menu images"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'menu-images');

DROP POLICY IF EXISTS "Admins can upload menu images" ON storage.objects;
CREATE POLICY "Admins can upload menu images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'menu-images' AND public.is_admin());

DROP POLICY IF EXISTS "Admins can update and delete menu images" ON storage.objects;
CREATE POLICY "Admins can update and delete menu images"
ON storage.objects FOR ALL
TO authenticated
USING (bucket_id = 'menu-images' AND public.is_admin());

-- RLS on storage.objects for payment-receipts
DROP POLICY IF EXISTS "Customers and guests can upload payment receipts" ON storage.objects;
CREATE POLICY "Customers and guests can upload payment receipts"
ON storage.objects FOR INSERT
TO anon, authenticated
WITH CHECK (bucket_id = 'payment-receipts');

DROP POLICY IF EXISTS "Admins and staff can view payment receipts" ON storage.objects;
CREATE POLICY "Admins and staff can view payment receipts"
ON storage.objects FOR SELECT
TO authenticated
USING (bucket_id = 'payment-receipts' AND public.is_staff_or_admin());
