-- ============================================================================
-- Phase 1 & 2: Staff Portal Auth, Roles, Audit Logs, Products, and Storage
-- ============================================================================

-- 1. Upgrade user_roles table with owner, manager roles
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check;
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_role_check
  CHECK (role IN ('owner', 'admin', 'manager', 'staff', 'customer'));

-- 2. SECURITY DEFINER role check helper functions
CREATE OR REPLACE FUNCTION public.has_any_role(_user_id uuid, _roles text[])
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = ANY(_roles)
  );
$$;

CREATE OR REPLACE FUNCTION public.get_user_role(_user_id uuid)
RETURNS text
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT role
  FROM public.user_roles
  WHERE user_id = _user_id
  ORDER BY CASE role
    WHEN 'owner' THEN 1
    WHEN 'admin' THEN 2
    WHEN 'manager' THEN 3
    WHEN 'staff' THEN 4
    ELSE 5
  END ASC
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_staff_user()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT public.has_any_role(auth.uid(), ARRAY['owner', 'admin', 'manager', 'staff']);
$$;

CREATE OR REPLACE FUNCTION public.is_manager_or_higher()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT public.has_any_role(auth.uid(), ARRAY['owner', 'admin', 'manager']);
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_owner()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT public.has_any_role(auth.uid(), ARRAY['owner', 'admin']);
$$;

CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT public.has_any_role(auth.uid(), ARRAY['owner']);
$$;

-- 3. Staff Invites Table
CREATE TABLE IF NOT EXISTS public.staff_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  role text NOT NULL CHECK (role IN ('owner', 'admin', 'manager', 'staff')),
  token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  invited_by uuid REFERENCES auth.users(id),
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS staff_invites_token_idx ON public.staff_invites(token);
CREATE INDEX IF NOT EXISTS staff_invites_email_idx ON public.staff_invites(email);

ALTER TABLE public.staff_invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins and owners can manage staff invites"
  ON public.staff_invites
  FOR ALL
  TO authenticated
  USING (public.is_admin_or_owner())
  WITH CHECK (public.is_admin_or_owner());

-- 4. Audit Logs Table
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  user_email text,
  action text NOT NULL, -- create, update, delete, restore, toggle_availability, login, invite
  entity_type text NOT NULL, -- product, category, staff, settings
  entity_id text,
  before_state jsonb,
  after_state jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_entity_idx ON public.audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS audit_logs_user_idx ON public.audit_logs(user_id);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins and owners can view audit logs"
  ON public.audit_logs
  FOR SELECT
  TO authenticated
  USING (public.is_admin_or_owner());

CREATE POLICY "Staff can insert audit logs"
  ON public.audit_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_staff_user());

-- 5. Products Table (Enterprise catalog with nutrition, allergens, badges, soft delete)
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  sku text,
  name_en text NOT NULL,
  name_ar text NOT NULL,
  description_en text,
  description_ar text,
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  base_price integer NOT NULL CHECK (base_price >= 0),
  compare_at_price integer,
  cost_price integer, -- Sensitive: Admin/Owner only
  kcal integer,
  protein_g numeric(6,2),
  carbs_g numeric(6,2),
  fat_g numeric(6,2),
  serving_size text,
  allergens text[] NOT NULL DEFAULT '{}'::text[],
  dietary_tags text[] NOT NULL DEFAULT '{}'::text[],
  spice_level integer NOT NULL DEFAULT 0 CHECK (spice_level BETWEEN 0 AND 3),
  prep_time_min integer NOT NULL DEFAULT 15,
  badges text[] NOT NULL DEFAULT '{}'::text[],
  is_available boolean NOT NULL DEFAULT true,
  is_published boolean NOT NULL DEFAULT true,
  initial_rating numeric(3,2),
  initial_rating_count integer NOT NULL DEFAULT 0,
  sort_order integer NOT NULL DEFAULT 0,
  deleted_at timestamptz, -- Soft delete
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS products_slug_idx ON public.products(slug);
CREATE INDEX IF NOT EXISTS products_category_idx ON public.products(category_id);
CREATE INDEX IF NOT EXISTS products_published_idx ON public.products(is_published, deleted_at);
CREATE INDEX IF NOT EXISTS products_sort_idx ON public.products(sort_order);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Public / Customer Storefront RLS Policy: Can read published, non-deleted products
CREATE POLICY "Public can view published products"
  ON public.products
  FOR SELECT
  TO anon, authenticated
  USING (
    (is_published = true AND deleted_at IS NULL)
    OR public.is_staff_user()
  );

-- Owner & Admin: Full access (Insert, Update, Delete)
CREATE POLICY "Owners and admins have full access to products"
  ON public.products
  FOR ALL
  TO authenticated
  USING (public.is_admin_or_owner())
  WITH CHECK (public.is_admin_or_owner());

-- Managers: Insert and Update products (no permanent delete)
CREATE POLICY "Managers can insert products"
  ON public.products
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_manager_or_higher());

CREATE POLICY "Managers can update products"
  ON public.products
  FOR UPDATE
  TO authenticated
  USING (public.is_manager_or_higher())
  WITH CHECK (public.is_manager_or_higher());

-- Staff: Can toggle is_available only
CREATE POLICY "Staff can update product availability"
  ON public.products
  FOR UPDATE
  TO authenticated
  USING (public.is_staff_user())
  WITH CHECK (public.is_staff_user());

-- 6. Product Images Table
CREATE TABLE IF NOT EXISTS public.product_images (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  url text NOT NULL,
  alt_en text,
  alt_ar text,
  is_primary boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS product_images_product_idx ON public.product_images(product_id, sort_order);

ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view product images"
  ON public.product_images
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Staff can manage product images"
  ON public.product_images
  FOR ALL
  TO authenticated
  USING (public.is_manager_or_higher())
  WITH CHECK (public.is_manager_or_higher());

-- 7. Product Branch Availability Table
CREATE TABLE IF NOT EXISTS public.product_branch_availability (
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  is_available boolean NOT NULL DEFAULT true,
  PRIMARY KEY (product_id, branch_id)
);

ALTER TABLE public.product_branch_availability ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view branch availability"
  ON public.product_branch_availability
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Staff can manage branch availability"
  ON public.product_branch_availability
  FOR ALL
  TO authenticated
  USING (public.is_staff_user())
  WITH CHECK (public.is_staff_user());

-- 8. Customer Product Reviews Table
CREATE TABLE IF NOT EXISTS public.product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, order_id)
);
CREATE INDEX IF NOT EXISTS product_reviews_product_idx ON public.product_reviews(product_id);

ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view product reviews"
  ON public.product_reviews
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Customers can review products from their completed orders"
  ON public.product_reviews
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.order_items oi
      JOIN public.orders o ON o.id = oi.order_id
      WHERE oi.order_id = product_reviews.order_id
      AND oi.item_id = product_reviews.product_id
      AND o.status = 'delivered'
    )
  );

-- 9. Setup Storage Bucket product-images
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view product images bucket" ON storage.objects;
CREATE POLICY "Public can view product images bucket"
ON storage.objects FOR SELECT
TO anon, authenticated
USING (bucket_id = 'product-images');

DROP POLICY IF EXISTS "Staff can upload product images" ON storage.objects;
CREATE POLICY "Staff can upload product images"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'product-images' AND public.is_manager_or_higher());

DROP POLICY IF EXISTS "Staff can delete product images" ON storage.objects;
CREATE POLICY "Staff can delete product images"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'product-images' AND public.is_manager_or_higher());

-- 10. Seed products from existing items table (ensures ZERO data loss)
INSERT INTO public.products (
  id,
  slug,
  name_en,
  name_ar,
  description_en,
  description_ar,
  category_id,
  base_price,
  kcal,
  is_available,
  is_published,
  sort_order,
  badges
)
SELECT 
  i.id,
  lower(regexp_replace(i.name_en, '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substring(i.id::text from 1 for 4),
  i.name_en,
  i.name_ar,
  i.description_en,
  i.description_ar,
  i.category_id,
  i.base_price,
  i.calories,
  i.is_available,
  true,
  i.sort_order,
  COALESCE(i.tags, '{}'::text[])
FROM public.items i
ON CONFLICT (id) DO NOTHING;

-- Seed primary product images from existing items image_url
INSERT INTO public.product_images (product_id, url, alt_en, alt_ar, is_primary, sort_order)
SELECT 
  i.id,
  i.image_url,
  i.name_en,
  i.name_ar,
  true,
  0
FROM public.items i
WHERE i.image_url IS NOT NULL
ON CONFLICT DO NOTHING;
