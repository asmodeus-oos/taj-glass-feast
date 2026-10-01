-- ============================================================================
-- TAJ MAHAL RESTAURANT - ULTIMATE MASTER DATABASE SCHEMA & SEED SCRIPT
-- FILE: supabase/migrations/20261001104000_full_site_schema_and_admin_seed.sql
-- PURPOSE: 100% FORCE-ENSURES ALL TABLES, ALL COLUMNS, ALL CONSTRAINTS,
--          ALL RLS POLICIES, STORAGE BUCKETS, USER mimix4ymu@gmail.com,
--          ROLES (owner/admin/staff), AND DEFAULT RESTAURANT SEED ROWS.
-- COMPATIBILITY: Supabase SQL Editor & Lovable (One-Click Idempotent Run)
-- ============================================================================

-- ============================================================================
-- 1. EXTENSIONS
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================================
-- 2. FORCE TABLES & FORCE-ENSURE EVERY COLUMN
-- ============================================================================

-- 2.1 Branches
CREATE TABLE IF NOT EXISTS public.branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS name_ar text NOT NULL DEFAULT 'تاج محل';
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS name_en text NOT NULL DEFAULT 'Taj Mahal';
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS phone text DEFAULT '+201220001234';
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS address_ar text;
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS address_en text;
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS lat double precision DEFAULT 31.4413;
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS lng double precision DEFAULT 31.6564;
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS logo_url text DEFAULT '/food/logo.jpg';
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS cover_url text DEFAULT '/food/cover.jpg';
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS brand_color text DEFAULT '#E8643C';
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS working_hours jsonb DEFAULT '{}'::jsonb;
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true;
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- 2.2 Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar text NOT NULL,
  name_en text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.branches(id) ON DELETE CASCADE;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS name_ar text NOT NULL DEFAULT '';
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS name_en text NOT NULL DEFAULT '';
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS description_ar text;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS description_en text;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true;
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE public.categories ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
CREATE INDEX IF NOT EXISTS categories_branch_idx ON public.categories(branch_id, sort_order);

-- 2.3 Storefront Items
CREATE TABLE IF NOT EXISTS public.items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar text NOT NULL,
  name_en text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS category_id uuid REFERENCES public.categories(id) ON DELETE CASCADE;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS name_ar text NOT NULL DEFAULT '';
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS name_en text NOT NULL DEFAULT '';
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS description_ar text;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS description_en text;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS base_price integer NOT NULL DEFAULT 0;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS is_available boolean DEFAULT true;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}'::text[];
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS calories integer;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS prep_time_minutes integer DEFAULT 15;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE public.items ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
CREATE INDEX IF NOT EXISTS items_category_idx ON public.items(category_id, sort_order);

-- 2.4 Item Variants
CREATE TABLE IF NOT EXISTS public.item_variants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  price_delta integer NOT NULL DEFAULT 0,
  is_default boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.item_variants ADD COLUMN IF NOT EXISTS item_id uuid REFERENCES public.items(id) ON DELETE CASCADE;
ALTER TABLE public.item_variants ADD COLUMN IF NOT EXISTS name_ar text NOT NULL DEFAULT '';
ALTER TABLE public.item_variants ADD COLUMN IF NOT EXISTS name_en text NOT NULL DEFAULT '';
ALTER TABLE public.item_variants ADD COLUMN IF NOT EXISTS price_delta integer DEFAULT 0;
ALTER TABLE public.item_variants ADD COLUMN IF NOT EXISTS is_default boolean DEFAULT false;
ALTER TABLE public.item_variants ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;
ALTER TABLE public.item_variants ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE INDEX IF NOT EXISTS item_variants_item_idx ON public.item_variants(item_id, sort_order);

-- 2.5 Option Groups
CREATE TABLE IF NOT EXISTS public.option_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id uuid NOT NULL REFERENCES public.items(id) ON DELETE CASCADE,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  is_required boolean NOT NULL DEFAULT false,
  min_select integer NOT NULL DEFAULT 0,
  max_select integer NOT NULL DEFAULT 1,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.option_groups ADD COLUMN IF NOT EXISTS item_id uuid REFERENCES public.items(id) ON DELETE CASCADE;
ALTER TABLE public.option_groups ADD COLUMN IF NOT EXISTS name_ar text NOT NULL DEFAULT '';
ALTER TABLE public.option_groups ADD COLUMN IF NOT EXISTS name_en text NOT NULL DEFAULT '';
ALTER TABLE public.option_groups ADD COLUMN IF NOT EXISTS is_required boolean DEFAULT false;
ALTER TABLE public.option_groups ADD COLUMN IF NOT EXISTS min_select integer DEFAULT 0;
ALTER TABLE public.option_groups ADD COLUMN IF NOT EXISTS max_select integer DEFAULT 1;
ALTER TABLE public.option_groups ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;
ALTER TABLE public.option_groups ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE INDEX IF NOT EXISTS option_groups_item_idx ON public.option_groups(item_id, sort_order);

-- 2.6 Options
CREATE TABLE IF NOT EXISTS public.options (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.option_groups(id) ON DELETE CASCADE,
  name_ar text NOT NULL,
  name_en text NOT NULL,
  price_delta integer NOT NULL DEFAULT 0,
  is_default boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.options ADD COLUMN IF NOT EXISTS group_id uuid REFERENCES public.option_groups(id) ON DELETE CASCADE;
ALTER TABLE public.options ADD COLUMN IF NOT EXISTS name_ar text NOT NULL DEFAULT '';
ALTER TABLE public.options ADD COLUMN IF NOT EXISTS name_en text NOT NULL DEFAULT '';
ALTER TABLE public.options ADD COLUMN IF NOT EXISTS price_delta integer DEFAULT 0;
ALTER TABLE public.options ADD COLUMN IF NOT EXISTS is_default boolean DEFAULT false;
ALTER TABLE public.options ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;
ALTER TABLE public.options ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE INDEX IF NOT EXISTS options_group_idx ON public.options(group_id, sort_order);

-- 2.7 Profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS full_name text DEFAULT 'Customer';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS addresses jsonb DEFAULT '[]'::jsonb;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();
UPDATE public.profiles SET user_id = id WHERE user_id IS NULL;
CREATE INDEX IF NOT EXISTS profiles_user_id_idx ON public.profiles(user_id);

-- 2.8 User Roles
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.user_roles ADD COLUMN IF NOT EXISTS role text;
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check;
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_role_check
  CHECK (role IN ('owner', 'admin', 'manager', 'staff', 'customer'));
CREATE UNIQUE INDEX IF NOT EXISTS user_roles_user_role_uidx ON public.user_roles(user_id, role);
CREATE INDEX IF NOT EXISTS user_roles_user_idx ON public.user_roles(user_id);

-- 2.9 Staff Invites
CREATE TABLE IF NOT EXISTS public.staff_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  role text NOT NULL,
  token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.staff_invites ADD COLUMN IF NOT EXISTS email text;
ALTER TABLE public.staff_invites ADD COLUMN IF NOT EXISTS role text DEFAULT 'staff';
ALTER TABLE public.staff_invites ADD COLUMN IF NOT EXISTS token text DEFAULT encode(gen_random_bytes(24), 'hex');
ALTER TABLE public.staff_invites ADD COLUMN IF NOT EXISTS invited_by uuid REFERENCES auth.users(id);
ALTER TABLE public.staff_invites ADD COLUMN IF NOT EXISTS expires_at timestamptz DEFAULT (now() + interval '7 days');
ALTER TABLE public.staff_invites ADD COLUMN IF NOT EXISTS used_at timestamptz;
ALTER TABLE public.staff_invites ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE INDEX IF NOT EXISTS staff_invites_token_idx ON public.staff_invites(token);
CREATE INDEX IF NOT EXISTS staff_invites_email_idx ON public.staff_invites(email);

-- 2.10 Audit Logs
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL DEFAULT 'action',
  entity_type text NOT NULL DEFAULT 'entity',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS user_email text;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS action text NOT NULL DEFAULT 'action';
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS entity_type text NOT NULL DEFAULT 'entity';
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS entity_id text;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS before_state jsonb;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS after_state jsonb;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS ip_address text;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS user_agent text;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_entity_idx ON public.audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS audit_logs_user_idx ON public.audit_logs(user_id);

-- 2.11 Delivery Zones
CREATE TABLE IF NOT EXISTS public.delivery_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar text NOT NULL,
  name_en text NOT NULL,
  delivery_fee integer NOT NULL DEFAULT 2500,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.delivery_zones ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.branches(id) ON DELETE CASCADE;
ALTER TABLE public.delivery_zones ADD COLUMN IF NOT EXISTS name_ar text NOT NULL DEFAULT '';
ALTER TABLE public.delivery_zones ADD COLUMN IF NOT EXISTS name_en text NOT NULL DEFAULT '';
ALTER TABLE public.delivery_zones ADD COLUMN IF NOT EXISTS delivery_fee integer DEFAULT 2500;
ALTER TABLE public.delivery_zones ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true;
ALTER TABLE public.delivery_zones ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;
ALTER TABLE public.delivery_zones ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE INDEX IF NOT EXISTS delivery_zones_branch_idx ON public.delivery_zones(branch_id, sort_order);

-- 2.12 Coupons
CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  discount_type text NOT NULL DEFAULT 'percentage',
  discount_value integer NOT NULL DEFAULT 10,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS code text;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS discount_type text DEFAULT 'percentage';
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS discount_value integer DEFAULT 10;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS min_order_amount integer DEFAULT 0;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS max_discount integer;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS starts_at timestamptz DEFAULT now();
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS expires_at timestamptz;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS usage_limit integer;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS used_count integer DEFAULT 0;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

-- 2.13 Orders (CRITICAL: FORCED user_id and all attributes)
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_name text NOT NULL DEFAULT 'Customer',
  phone text NOT NULL DEFAULT '',
  total integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS order_number text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS order_type text DEFAULT 'delivery';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS customer_name text NOT NULL DEFAULT 'Customer';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS area text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS address text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS promo_code text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS subtotal integer DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS delivery_fee integer DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS discount integer DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS total integer DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS status text DEFAULT 'received';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'cod';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'unpaid';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS access_token text DEFAULT encode(gen_random_bytes(16), 'hex');
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS idempotency_key text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS scheduled_time text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS sender_wallet text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_reference text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS receipt_url text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

CREATE INDEX IF NOT EXISTS orders_branch_idx ON public.orders(branch_id);
CREATE INDEX IF NOT EXISTS orders_user_idx ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS orders_status_idx ON public.orders(status);
CREATE INDEX IF NOT EXISTS orders_created_idx ON public.orders(created_at DESC);

-- 2.14 Order Items
CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  name_ar text NOT NULL DEFAULT '',
  name_en text NOT NULL DEFAULT '',
  quantity integer NOT NULL DEFAULT 1,
  unit_price integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS item_id uuid REFERENCES public.items(id) ON DELETE SET NULL;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS name_ar text NOT NULL DEFAULT '';
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS name_en text NOT NULL DEFAULT '';
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS variant_ar text;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS variant_en text;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS options_ar text[] DEFAULT '{}'::text[];
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS options_en text[] DEFAULT '{}'::text[];
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS quantity integer DEFAULT 1;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS unit_price integer DEFAULT 0;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE INDEX IF NOT EXISTS order_items_order_idx ON public.order_items(order_id);

-- 2.15 Payments
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  method text NOT NULL DEFAULT 'cod',
  amount integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS order_id uuid REFERENCES public.orders(id) ON DELETE CASCADE;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS method text DEFAULT 'cod';
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending';
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS amount integer DEFAULT 0;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS currency text DEFAULT 'EGP';
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS sender_wallet text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS reference text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS proof_url text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS verified_by uuid REFERENCES auth.users(id);
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS verified_at timestamptz;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS raw_payload jsonb DEFAULT '{}'::jsonb;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE INDEX IF NOT EXISTS payments_order_idx ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS payments_status_idx ON public.payments(status);

-- 2.16 Products (Staff Portal Catalog)
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name_en text NOT NULL,
  name_ar text NOT NULL,
  base_price integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS slug text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS sku text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS name_en text NOT NULL DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS name_ar text NOT NULL DEFAULT '';
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description_en text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description_ar text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS base_price integer DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS compare_at_price integer;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS cost_price integer;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS kcal integer;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS protein_g numeric(6,2);
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS carbs_g numeric(6,2);
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS fat_g numeric(6,2);
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS serving_size text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS allergens text[] DEFAULT '{}'::text[];
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS dietary_tags text[] DEFAULT '{}'::text[];
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS spice_level integer DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS prep_time_min integer DEFAULT 15;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS badges text[] DEFAULT '{}'::text[];
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_available boolean DEFAULT true;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS is_published boolean DEFAULT true;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS initial_rating numeric(3,2);
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS initial_rating_count integer DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS deleted_at timestamptz;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

CREATE INDEX IF NOT EXISTS products_slug_idx ON public.products(slug);
CREATE INDEX IF NOT EXISTS products_category_idx ON public.products(category_id);
CREATE INDEX IF NOT EXISTS products_published_idx ON public.products(is_published, deleted_at);
CREATE INDEX IF NOT EXISTS products_sort_idx ON public.products(sort_order);

-- 2.17 Product Images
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
ALTER TABLE public.product_images ADD COLUMN IF NOT EXISTS product_id uuid REFERENCES public.products(id) ON DELETE CASCADE;
ALTER TABLE public.product_images ADD COLUMN IF NOT EXISTS url text;
ALTER TABLE public.product_images ADD COLUMN IF NOT EXISTS alt_en text;
ALTER TABLE public.product_images ADD COLUMN IF NOT EXISTS alt_ar text;
ALTER TABLE public.product_images ADD COLUMN IF NOT EXISTS is_primary boolean DEFAULT false;
ALTER TABLE public.product_images ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;
ALTER TABLE public.product_images ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE INDEX IF NOT EXISTS product_images_product_idx ON public.product_images(product_id, sort_order);

-- 2.18 Product Branch Availability
CREATE TABLE IF NOT EXISTS public.product_branch_availability (
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  is_available boolean NOT NULL DEFAULT true,
  PRIMARY KEY (product_id, branch_id)
);
ALTER TABLE public.product_branch_availability ADD COLUMN IF NOT EXISTS is_available boolean DEFAULT true;

-- 2.19 Product Reviews
CREATE TABLE IF NOT EXISTS public.product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  customer_name text NOT NULL DEFAULT 'Customer',
  rating integer NOT NULL DEFAULT 5,
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (product_id, order_id)
);
ALTER TABLE public.product_reviews ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.product_reviews ADD COLUMN IF NOT EXISTS customer_name text DEFAULT 'Customer';
ALTER TABLE public.product_reviews ADD COLUMN IF NOT EXISTS rating integer DEFAULT 5;
ALTER TABLE public.product_reviews ADD COLUMN IF NOT EXISTS comment text;
ALTER TABLE public.product_reviews ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();
CREATE INDEX IF NOT EXISTS product_reviews_product_idx ON public.product_reviews(product_id);

-- 2.20 App Settings
CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_settings ADD COLUMN IF NOT EXISTS value jsonb DEFAULT '{}'::jsonb;
ALTER TABLE public.app_settings ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.app_settings ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- ============================================================================
-- 3. FORCE SECURITY DEFINER FUNCTIONS (Prevents Recursive RLS)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role text)
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  );
$$;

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

CREATE OR REPLACE FUNCTION public.is_admin()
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
  SELECT public.has_role(auth.uid(), 'owner');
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

CREATE OR REPLACE FUNCTION public.is_manager_or_higher()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT public.has_any_role(auth.uid(), ARRAY['owner', 'admin', 'manager']);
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

CREATE OR REPLACE FUNCTION public.is_staff_or_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT public.has_any_role(auth.uid(), ARRAY['owner', 'admin', 'manager', 'staff']);
$$;

-- ============================================================================
-- 4. FORCE ROW LEVEL SECURITY (RLS) & FORCE REPLACE POLICIES
-- ============================================================================

ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.item_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.option_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.delivery_zones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_invites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_branch_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.app_settings ENABLE ROW LEVEL SECURITY;

-- 4.1 Branches Policies
DROP POLICY IF EXISTS "Public can view branches" ON public.branches;
CREATE POLICY "Public can view branches" ON public.branches FOR SELECT TO anon, authenticated USING (is_active = true OR public.is_staff_user());
DROP POLICY IF EXISTS "Admins can manage branches" ON public.branches;
CREATE POLICY "Admins can manage branches" ON public.branches FOR ALL TO authenticated USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

-- 4.2 Categories Policies
DROP POLICY IF EXISTS "Public can view categories" ON public.categories;
CREATE POLICY "Public can view categories" ON public.categories FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Staff can manage categories" ON public.categories;
CREATE POLICY "Staff can manage categories" ON public.categories FOR ALL TO authenticated USING (public.is_manager_or_higher()) WITH CHECK (public.is_manager_or_higher());

-- 4.3 Items Policies
DROP POLICY IF EXISTS "Public can view active items" ON public.items;
CREATE POLICY "Public can view active items" ON public.items FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Staff can manage items" ON public.items;
CREATE POLICY "Staff can manage items" ON public.items FOR ALL TO authenticated USING (public.is_staff_user()) WITH CHECK (public.is_staff_user());

-- 4.4 Item Variants & Options Policies
DROP POLICY IF EXISTS "Public can view item variants" ON public.item_variants;
CREATE POLICY "Public can view item variants" ON public.item_variants FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Staff can manage item variants" ON public.item_variants;
CREATE POLICY "Staff can manage item variants" ON public.item_variants FOR ALL TO authenticated USING (public.is_manager_or_higher()) WITH CHECK (public.is_manager_or_higher());

DROP POLICY IF EXISTS "Public can view option groups" ON public.option_groups;
CREATE POLICY "Public can view option groups" ON public.option_groups FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Staff can manage option groups" ON public.option_groups;
CREATE POLICY "Staff can manage option groups" ON public.option_groups FOR ALL TO authenticated USING (public.is_manager_or_higher()) WITH CHECK (public.is_manager_or_higher());

DROP POLICY IF EXISTS "Public can view options" ON public.options;
CREATE POLICY "Public can view options" ON public.options FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Staff can manage options" ON public.options;
CREATE POLICY "Staff can manage options" ON public.options FOR ALL TO authenticated USING (public.is_manager_or_higher()) WITH CHECK (public.is_manager_or_higher());

-- 4.5 Delivery Zones Policies
DROP POLICY IF EXISTS "Public can view active delivery zones" ON public.delivery_zones;
CREATE POLICY "Public can view active delivery zones" ON public.delivery_zones FOR SELECT TO anon, authenticated USING (is_active = true OR public.is_staff_user());
DROP POLICY IF EXISTS "Admins can manage delivery zones" ON public.delivery_zones;
CREATE POLICY "Admins can manage delivery zones" ON public.delivery_zones FOR ALL TO authenticated USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

-- 4.6 Coupons Policies
DROP POLICY IF EXISTS "Public can view active coupons" ON public.coupons;
CREATE POLICY "Public can view active coupons" ON public.coupons FOR SELECT TO anon, authenticated USING (is_active = true AND (expires_at IS NULL OR expires_at > now()));
DROP POLICY IF EXISTS "Admins can manage coupons" ON public.coupons;
CREATE POLICY "Admins can manage coupons" ON public.coupons FOR ALL TO authenticated USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

-- 4.7 App Settings Policies
DROP POLICY IF EXISTS "Public can read app settings" ON public.app_settings;
CREATE POLICY "Public can read app settings" ON public.app_settings FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Admins can manage app settings" ON public.app_settings;
CREATE POLICY "Admins can manage app settings" ON public.app_settings FOR ALL TO authenticated USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

-- 4.8 User Roles Policies
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin_or_owner());
DROP POLICY IF EXISTS "Admins can manage user roles" ON public.user_roles;
CREATE POLICY "Admins can manage user roles" ON public.user_roles FOR ALL TO authenticated USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

-- 4.9 Profiles Policies
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (
  user_id = auth.uid() OR id = auth.uid() OR public.is_staff_user()
);
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (
  user_id = auth.uid() OR id = auth.uid()
) WITH CHECK (
  user_id = auth.uid() OR id = auth.uid()
);
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (
  user_id = auth.uid() OR id = auth.uid()
);

-- 4.10 Orders Policies
DROP POLICY IF EXISTS "Public can insert orders" ON public.orders;
CREATE POLICY "Public can insert orders" ON public.orders FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Customers can view their own orders" ON public.orders;
CREATE POLICY "Customers can view their own orders" ON public.orders FOR SELECT TO anon, authenticated USING (
  (user_id IS NOT NULL AND user_id = auth.uid())
  OR public.is_staff_user()
);
DROP POLICY IF EXISTS "Staff can update orders" ON public.orders;
CREATE POLICY "Staff can update orders" ON public.orders FOR UPDATE TO authenticated USING (public.is_staff_user()) WITH CHECK (public.is_staff_user());

-- 4.11 Order Items Policies
DROP POLICY IF EXISTS "Public can insert order items" ON public.order_items;
CREATE POLICY "Public can insert order items" ON public.order_items FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Users can view items of permitted orders" ON public.order_items;
CREATE POLICY "Users can view items of permitted orders" ON public.order_items FOR SELECT TO anon, authenticated USING (
  EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = order_items.order_id
    AND (
      public.is_staff_user()
      OR (o.user_id IS NOT NULL AND o.user_id = auth.uid())
    )
  )
);
DROP POLICY IF EXISTS "Staff can manage order items" ON public.order_items;
CREATE POLICY "Staff can manage order items" ON public.order_items FOR ALL TO authenticated USING (public.is_staff_user()) WITH CHECK (public.is_staff_user());

-- 4.12 Payments Policies
DROP POLICY IF EXISTS "Users can insert payments" ON public.payments;
CREATE POLICY "Users can insert payments" ON public.payments FOR INSERT TO anon, authenticated WITH CHECK (true);
DROP POLICY IF EXISTS "Users can view payments of their orders" ON public.payments;
CREATE POLICY "Users can view payments of their orders" ON public.payments FOR SELECT TO anon, authenticated USING (
  EXISTS (
    SELECT 1 FROM public.orders o
    WHERE o.id = payments.order_id
    AND (
      public.is_staff_user()
      OR (o.user_id IS NOT NULL AND o.user_id = auth.uid())
    )
  )
);
DROP POLICY IF EXISTS "Staff can manage payments" ON public.payments;
CREATE POLICY "Staff can manage payments" ON public.payments FOR ALL TO authenticated USING (public.is_staff_user()) WITH CHECK (public.is_staff_user());

-- 4.13 Products (Staff Portal Catalog) Policies
DROP POLICY IF EXISTS "Public can view published products" ON public.products;
CREATE POLICY "Public can view published products" ON public.products FOR SELECT TO anon, authenticated USING (
  (is_published = true AND deleted_at IS NULL)
  OR public.is_staff_user()
);
DROP POLICY IF EXISTS "Owners and admins have full access to products" ON public.products;
CREATE POLICY "Owners and admins have full access to products" ON public.products FOR ALL TO authenticated USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());
DROP POLICY IF EXISTS "Managers can insert products" ON public.products;
CREATE POLICY "Managers can insert products" ON public.products FOR INSERT TO authenticated WITH CHECK (public.is_manager_or_higher());
DROP POLICY IF EXISTS "Managers can update products" ON public.products;
CREATE POLICY "Managers can update products" ON public.products FOR UPDATE TO authenticated USING (public.is_manager_or_higher()) WITH CHECK (public.is_manager_or_higher());
DROP POLICY IF EXISTS "Staff can update product availability" ON public.products;
CREATE POLICY "Staff can update product availability" ON public.products FOR UPDATE TO authenticated USING (public.is_staff_user()) WITH CHECK (public.is_staff_user());

-- 4.14 Product Images Policies
DROP POLICY IF EXISTS "Public can view product images" ON public.product_images;
CREATE POLICY "Public can view product images" ON public.product_images FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Staff can manage product images" ON public.product_images;
CREATE POLICY "Staff can manage product images" ON public.product_images FOR ALL TO authenticated USING (public.is_manager_or_higher()) WITH CHECK (public.is_manager_or_higher());

-- 4.15 Product Branch Availability Policies
DROP POLICY IF EXISTS "Public can view branch availability" ON public.product_branch_availability;
CREATE POLICY "Public can view branch availability" ON public.product_branch_availability FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Staff can manage branch availability" ON public.product_branch_availability;
CREATE POLICY "Staff can manage branch availability" ON public.product_branch_availability FOR ALL TO authenticated USING (public.is_staff_user()) WITH CHECK (public.is_staff_user());

-- 4.16 Product Reviews Policies
DROP POLICY IF EXISTS "Public can view product reviews" ON public.product_reviews;
CREATE POLICY "Public can view product reviews" ON public.product_reviews FOR SELECT TO anon, authenticated USING (true);
DROP POLICY IF EXISTS "Customers can review products from completed orders" ON public.product_reviews;
CREATE POLICY "Customers can review products from completed orders" ON public.product_reviews FOR INSERT TO anon, authenticated WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.order_items oi
    JOIN public.orders o ON o.id = oi.order_id
    WHERE oi.order_id = product_reviews.order_id
    AND oi.item_id = product_reviews.product_id
    AND o.status = 'delivered'
  )
);

-- 4.17 Staff Invites & Audit Logs Policies
DROP POLICY IF EXISTS "Admins and owners can manage staff invites" ON public.staff_invites;
CREATE POLICY "Admins and owners can manage staff invites" ON public.staff_invites FOR ALL TO authenticated USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

DROP POLICY IF EXISTS "Admins and owners can view audit logs" ON public.audit_logs;
CREATE POLICY "Admins and owners can view audit logs" ON public.audit_logs FOR SELECT TO authenticated USING (public.is_admin_or_owner());
DROP POLICY IF EXISTS "Staff can insert audit logs" ON public.audit_logs;
CREATE POLICY "Staff can insert audit logs" ON public.audit_logs FOR INSERT TO authenticated WITH CHECK (public.is_staff_user());

-- ============================================================================
-- 5. FORCE STORAGE BUCKETS & STORAGE POLICIES
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('product-images', 'product-images', true, 5242880, ARRAY['image/jpeg', 'image/png', 'image/webp']),
  ('receipts', 'receipts', true, 10485760, ARRAY['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view product images bucket" ON storage.objects;
CREATE POLICY "Public can view product images bucket" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'product-images');
DROP POLICY IF EXISTS "Staff can upload product images" ON storage.objects;
CREATE POLICY "Staff can upload product images" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-images' AND public.is_manager_or_higher());
DROP POLICY IF EXISTS "Staff can delete product images" ON storage.objects;
CREATE POLICY "Staff can delete product images" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'product-images' AND public.is_manager_or_higher());

DROP POLICY IF EXISTS "Public can upload receipts" ON storage.objects;
CREATE POLICY "Public can upload receipts" ON storage.objects FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'receipts');
DROP POLICY IF EXISTS "Staff can view receipts" ON storage.objects;
CREATE POLICY "Staff can view receipts" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id = 'receipts');

-- ============================================================================
-- 6. FORCE-PROVISION USER: mimix4ymu@gmail.com (Password: 5971352486)
-- ROLES: owner, admin, staff
-- ============================================================================

DO $$
DECLARE
  target_user_id uuid;
  target_email text := 'mimix4ymu@gmail.com';
  target_password text := '5971352486';
  hashed_password text;
BEGIN
  -- Generate Blowfish hash
  hashed_password := crypt(target_password, gen_salt('bf'));

  -- Check if user already exists
  SELECT id INTO target_user_id FROM auth.users WHERE email = target_email;

  IF target_user_id IS NULL THEN
    target_user_id := gen_random_uuid();

    INSERT INTO auth.users (
      instance_id,
      id,
      aud,
      role,
      email,
      encrypted_password,
      email_confirmed_at,
      raw_app_meta_data,
      raw_user_meta_data,
      created_at,
      updated_at,
      confirmation_token,
      email_change,
      email_change_token_new,
      recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000',
      target_user_id,
      'authenticated',
      'authenticated',
      target_email,
      hashed_password,
      now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Mimix Admin"}'::jsonb,
      now(),
      now(),
      '',
      '',
      '',
      ''
    );

    BEGIN
      INSERT INTO auth.identities (
        id,
        user_id,
        identity_data,
        provider,
        provider_id,
        last_sign_in_at,
        created_at,
        updated_at
      ) VALUES (
        target_user_id,
        target_user_id,
        jsonb_build_object('sub', target_user_id::text, 'email', target_email),
        'email',
        target_email,
        now(),
        now(),
        now()
      ) ON CONFLICT DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;
  ELSE
    -- User exists: force update password & confirm email
    UPDATE auth.users
    SET 
      encrypted_password = hashed_password,
      email_confirmed_at = COALESCE(email_confirmed_at, now()),
      updated_at = now()
    WHERE id = target_user_id;
  END IF;

  -- Ensure profile
  BEGIN
    INSERT INTO public.profiles (id, user_id, full_name, phone)
    VALUES (target_user_id, target_user_id, 'Mimix Admin', '+201000000000')
    ON CONFLICT (id) DO UPDATE SET full_name = 'Mimix Admin';
  EXCEPTION WHEN OTHERS THEN
    BEGIN
      INSERT INTO public.profiles (user_id, full_name, phone)
      VALUES (target_user_id, 'Mimix Admin', '+201000000000')
      ON CONFLICT DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      NULL;
    END;
  END;

  -- Force assign owner, admin, staff roles
  DELETE FROM public.user_roles WHERE user_id = target_user_id;
  INSERT INTO public.user_roles (user_id, role)
  VALUES 
    (target_user_id, 'owner'),
    (target_user_id, 'admin'),
    (target_user_id, 'staff');

END $$;

-- ============================================================================
-- 7. FORCE-UPSERT RESTAURANT SEED DATA
-- ============================================================================

-- Seed New Damietta Branch
INSERT INTO public.branches (slug, name_ar, name_en, phone, address_ar, address_en, lat, lng, logo_url, cover_url, brand_color, working_hours)
VALUES (
  'new-damietta', 
  'تاج محل — دمياط الجديدة', 
  'Taj Mahal — New Damietta', 
  '+201220001234',
  'الحي الأول، شارع الجلاء، دمياط الجديدة، دمياط', 
  'District 1, El Galaa St., New Damietta, Damietta',
  31.4413, 
  31.6564, 
  '/food/logo.jpg', 
  '/food/cover.jpg', 
  '#E8643C',
  '{"sat":["10:00","02:00"],"sun":["10:00","02:00"],"mon":["10:00","02:00"],"tue":["10:00","02:00"],"wed":["10:00","02:00"],"thu":["10:00","03:00"],"fri":["12:00","03:00"]}'::jsonb
)
ON CONFLICT (slug) DO UPDATE SET
  name_ar = EXCLUDED.name_ar,
  name_en = EXCLUDED.name_en,
  phone = EXCLUDED.phone,
  address_ar = EXCLUDED.address_ar,
  address_en = EXCLUDED.address_en,
  working_hours = EXCLUDED.working_hours;

-- Seed Delivery Zones
INSERT INTO public.delivery_zones (branch_id, name_ar, name_en, delivery_fee, sort_order)
SELECT b.id, v.ar, v.en, v.fee, v.so
FROM public.branches b, (VALUES
  ('الحي الأول والشارع المركزي', 'District 1 & Central St', 1500, 1),
  ('الحي الثاني والمنطقة المركزية', 'District 2 & City Center', 2000, 2),
  ('الحي الثالث والرابع', 'District 3 & 4', 2500, 3),
  ('منطقة الشاليهات والقرى السياحية', 'Chalets & Tourist Villages', 3500, 4),
  ('المنطقة الصناعية وميناء دمياط', 'Industrial Zone & Port', 4500, 5)
) AS v(ar, en, fee, so)
WHERE b.slug = 'new-damietta'
ON CONFLICT DO NOTHING;

-- Seed Default Coupons
INSERT INTO public.coupons (code, discount_type, discount_value, min_order_amount, is_active)
VALUES
  ('TAJ10', 'percentage', 10, 10000, true),
  ('WELCOME', 'percentage', 15, 5000, true)
ON CONFLICT (code) DO NOTHING;

-- Seed App Settings
INSERT INTO public.app_settings (key, value, description)
VALUES
  ('payment_methods', '{"cod": true, "vodafone_cash": true, "instapay": true, "orange_cash": true, "etisalat_cash": true, "we_pay": true, "card": false, "fawry": false}'::jsonb, 'Enabled payment gateways and manual wallets'),
  ('vodafone_cash_number', '"01023456789"'::jsonb, 'Vodafone Cash receiver wallet number'),
  ('instapay_handle', '"tajmahal@instapay"'::jsonb, 'InstaPay IPA / address identifier')
ON CONFLICT (key) DO UPDATE SET
  value = EXCLUDED.value,
  description = EXCLUDED.description;

-- Sync Storefront Items into Enterprise Products Catalog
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
ON CONFLICT (id) DO UPDATE SET
  name_en = EXCLUDED.name_en,
  name_ar = EXCLUDED.name_ar,
  base_price = EXCLUDED.base_price,
  kcal = EXCLUDED.kcal,
  is_available = EXCLUDED.is_available;

-- Seed Product Images from Items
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

-- ============================================================================
-- 8. VERIFICATION AUDIT QUERY (Returns confirmation row in SQL Editor)
-- ============================================================================
SELECT 
  u.id AS user_id,
  u.email,
  u.email_confirmed_at IS NOT NULL AS email_confirmed,
  COALESCE(array_agg(r.role), '{}') AS roles,
  EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='orders' AND column_name='user_id') AS orders_has_user_id,
  EXISTS(SELECT 1 FROM information_schema.columns WHERE table_schema='public' AND table_name='profiles' AND column_name='user_id') AS profiles_has_user_id
FROM auth.users u
LEFT JOIN public.user_roles r ON r.user_id = u.id
WHERE u.email = 'mimix4ymu@gmail.com'
GROUP BY u.id, u.email, u.email_confirmed_at;
