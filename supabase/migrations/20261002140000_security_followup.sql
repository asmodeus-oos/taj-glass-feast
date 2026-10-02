-- Security follow-up: close service-only support tables and prevent public
-- product cost disclosure. This migration is forward-only and preserves data.

-- The durable limiter is used exclusively by trusted server functions.
ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.rate_limits FROM anon, authenticated;

-- RLS filters rows, not columns. Storefront queries never need acquisition
-- cost, so revoke that column from browser roles; staff reads run through the
-- authenticated server function using the service role after role validation.
REVOKE SELECT (cost_price) ON TABLE public.products FROM anon, authenticated;

-- Avoid relying on a broad table privilege being granted in a future project
-- configuration. The policy remains the row-level source of truth.
REVOKE INSERT, UPDATE, DELETE ON TABLE public.products FROM anon;

-- Product image object keys are generated server-side with a UUID. Restrict
-- direct browser uploads to the same unguessable shape in addition to bucket
-- MIME/size enforcement. Existing uploads remain readable.
DROP POLICY IF EXISTS "Staff can upload product images with random keys" ON storage.objects;
CREATE POLICY "Staff can upload product images with random keys"
ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'product-images'
  AND public.is_manager_or_higher()
  AND storage.filename(name) ~ '^[a-f0-9]{32}\.(jpg|jpeg|png|webp)$'
);

-- The former general policy is intentionally removed after the narrower rule.
DROP POLICY IF EXISTS "Staff can upload product images" ON storage.objects;
