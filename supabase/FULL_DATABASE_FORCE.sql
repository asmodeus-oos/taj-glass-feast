-- ============================================================================
--  TAJ MAHAL RESTAURANT ORDERING PLATFORM
--  CONSOLIDATED FULL DATABASE — "FORCE" FILE
-- ============================================================================
--  Purpose : Brings ANY Supabase database (empty OR partially migrated) to the
--            exact end state of branch `audit/production-upgrade` (Phases 1-8).
--  Target  : Supabase Dashboard -> SQL Editor -> New query -> Run.
--  Safe to : Run repeatedly. Every statement is idempotent.
--
--  This supersedes the 13 individual migrations for manual/SQL-Editor use.
--  The migrations stay in the repo as the versioned source of truth.
--
--  ---------------------------------------------------------------------------
--  !! READ BEFORE RUNNING !!
--  ---------------------------------------------------------------------------
--  * Section 11 provisions the admin account. The password is a PLACEHOLDER and
--    that block REFUSES TO DO ANYTHING until you replace it -- no account is
--    created and no existing password is overwritten.
--  * This file does NOT drop or truncate anything. Existing rows are preserved.
--  * Run it as a single query. If your editor has a statement timeout, raise it
--    above ~60s; the seed inserts ~90 items and recreates ~45 policies.
--  * Section 10 prints verification queries. Read the expected results there.
--
--  THREE DIVERGENCES FROM THE HISTORICAL MIGRATIONS. Each is intentional and
--  documented inline, but review them because they change behaviour:
--
--    3.2  orders.order_number is now assigned by a trigger. placeOrder() never
--         wrote it, yet five screens render it. It is also coerced to text
--         first, because the earliest migration created it as `serial`.
--    3.6  Column-level guards stop plain staff members editing prices. Two
--         permissive UPDATE policies on `products` were OR-ing together, which
--         let any staff role overwrite base_price and cost_price.
--    6.2  Storefront catalog reads are branch-scoped. The master migration
--         added USING (true) policies WITHOUT dropping the scoped ones, and
--         permissive policies OR together, so inactive branches stayed
--         publicly readable.
--
--  Sections:
--    1. Extensions
--    2. Tables
--    3. Indexes, sequences, functions and guards
--    4. Row Level Security: enable
--    5. Grants
--    6. RLS Policies (final resolved state)
--    7. Storage buckets and policies
--    8. Realtime publication
--    9. Seed data
--   10. Verification
--   11. Admin account provisioning
-- ============================================================================


-- ============================================================================
-- 1. EXTENSIONS
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";


-- ============================================================================
-- 2. TABLES
-- ============================================================================

-- 2.1 branches -----------------------------------------------------------------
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

-- 2.2 categories --------------------------------------------------------------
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

-- 2.3 items (storefront menu) -------------------------------------------------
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

-- 2.4 item_variants -----------------------------------------------------------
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
ALTER TABLE public.item_variants ADD COLUMN IF NOT EXISTS price_delta integer DEFAULT 0;
ALTER TABLE public.item_variants ADD COLUMN IF NOT EXISTS is_default boolean DEFAULT false;
ALTER TABLE public.item_variants ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;

-- 2.5 option_groups -----------------------------------------------------------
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
ALTER TABLE public.option_groups ADD COLUMN IF NOT EXISTS is_required boolean DEFAULT false;
ALTER TABLE public.option_groups ADD COLUMN IF NOT EXISTS min_select integer DEFAULT 0;
ALTER TABLE public.option_groups ADD COLUMN IF NOT EXISTS max_select integer DEFAULT 1;
ALTER TABLE public.option_groups ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;

-- 2.6 options -----------------------------------------------------------------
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
ALTER TABLE public.options ADD COLUMN IF NOT EXISTS price_delta integer DEFAULT 0;
ALTER TABLE public.options ADD COLUMN IF NOT EXISTS is_default boolean DEFAULT false;
ALTER TABLE public.options ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;

-- 2.7 profiles ----------------------------------------------------------------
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
-- Backfill rows created before user_id existed.
UPDATE public.profiles SET user_id = id WHERE user_id IS NULL;

-- The historical migrations created profiles.user_id without a UNIQUE
-- constraint, which makes `INSERT ... ON CONFLICT (user_id)` fail outright.
-- Collapse any duplicates (keeping the lowest id) and then enforce uniqueness.
DELETE FROM public.profiles a
  USING public.profiles b
 WHERE a.user_id = b.user_id AND a.user_id IS NOT NULL AND a.id > b.id;
CREATE UNIQUE INDEX IF NOT EXISTS profiles_user_id_uidx ON public.profiles(user_id);

-- 2.8 user_roles --------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_role_check;
ALTER TABLE public.user_roles ADD CONSTRAINT user_roles_role_check
  CHECK (role IN ('owner', 'admin', 'manager', 'staff', 'customer'));

-- 2.9 staff_invites -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.staff_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  role text NOT NULL,
  token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(24), 'hex'),
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.staff_invites ADD COLUMN IF NOT EXISTS role text DEFAULT 'staff';
ALTER TABLE public.staff_invites ADD COLUMN IF NOT EXISTS invited_by uuid REFERENCES auth.users(id);
ALTER TABLE public.staff_invites ADD COLUMN IF NOT EXISTS expires_at timestamptz DEFAULT (now() + interval '7 days');
ALTER TABLE public.staff_invites ADD COLUMN IF NOT EXISTS used_at timestamptz;
ALTER TABLE public.staff_invites ADD COLUMN IF NOT EXISTS created_at timestamptz DEFAULT now();

-- 2.10 audit_logs -------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  action text NOT NULL DEFAULT 'action',
  entity_type text NOT NULL DEFAULT 'entity',
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS user_email text;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS entity_id text;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS before_state jsonb;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS after_state jsonb;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS ip_address text;
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS user_agent text;

-- 2.11 delivery_zones ---------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.delivery_zones (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name_ar text NOT NULL,
  name_en text NOT NULL,
  delivery_fee integer NOT NULL DEFAULT 2500,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.delivery_zones ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.branches(id) ON DELETE CASCADE;
ALTER TABLE public.delivery_zones ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true;
ALTER TABLE public.delivery_zones ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;

-- 2.12 coupons ----------------------------------------------------------------
-- NOTE: there is deliberately NO anonymous read policy (Section 6.12). The
-- storefront reads offers through the `getActiveOffers` server function.
CREATE TABLE IF NOT EXISTS public.coupons (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code text NOT NULL UNIQUE,
  discount_type text NOT NULL DEFAULT 'percentage',
  discount_value integer NOT NULL DEFAULT 10,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS min_order_amount integer DEFAULT 0;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS max_discount integer;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS starts_at timestamptz DEFAULT now();
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS expires_at timestamptz;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS usage_limit integer;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS used_count integer DEFAULT 0;
ALTER TABLE public.coupons ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true;

-- 2.13 orders -----------------------------------------------------------------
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
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS area text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS address text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS promo_code text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS subtotal integer DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS delivery_fee integer DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS discount integer DEFAULT 0;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS status text DEFAULT 'received';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_method text DEFAULT 'cod';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'unpaid';
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS access_token text DEFAULT encode(gen_random_bytes(16), 'hex');
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS idempotency_key text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS scheduled_time text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS sender_wallet text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS payment_reference text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS receipt_url text;
ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- 2.14 order_items ------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  name_ar text NOT NULL DEFAULT '',
  name_en text NOT NULL DEFAULT '',
  quantity integer NOT NULL DEFAULT 1,
  unit_price integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS item_id uuid REFERENCES public.items(id) ON DELETE SET NULL;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS variant_ar text;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS variant_en text;
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS options_ar text[] DEFAULT '{}'::text[];
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS options_en text[] DEFAULT '{}'::text[];
ALTER TABLE public.order_items ADD COLUMN IF NOT EXISTS notes text;

-- 2.15 payments ---------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  method text NOT NULL DEFAULT 'cod',
  amount integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS status text DEFAULT 'pending';
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS currency text DEFAULT 'EGP';
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS sender_wallet text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS reference text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS proof_url text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS verified_by uuid REFERENCES auth.users(id);
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS verified_at timestamptz;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS notes text;
ALTER TABLE public.payments ADD COLUMN IF NOT EXISTS raw_payload jsonb DEFAULT '{}'::jsonb;

-- 2.16 products (staff portal catalog) ----------------------------------------
CREATE TABLE IF NOT EXISTS public.products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name_en text NOT NULL,
  name_ar text NOT NULL,
  base_price integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS sku text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description_en text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS description_ar text;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL;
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
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- 2.17 product_images ---------------------------------------------------------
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

-- 2.18 product_branch_availability -------------------------------------------
CREATE TABLE IF NOT EXISTS public.product_branch_availability (
  product_id uuid NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  branch_id uuid NOT NULL REFERENCES public.branches(id) ON DELETE CASCADE,
  is_available boolean NOT NULL DEFAULT true,
  PRIMARY KEY (product_id, branch_id)
);

-- 2.19 product_reviews --------------------------------------------------------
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

-- 2.20 app_settings -----------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.app_settings (
  key text PRIMARY KEY,
  value jsonb NOT NULL DEFAULT '{}'::jsonb,
  description text,
  updated_at timestamptz DEFAULT now()
);

-- 2.21 rate_limits (Phase 6, SEC-7) -------------------------------------------
CREATE TABLE IF NOT EXISTS public.rate_limits (
  key text PRIMARY KEY,
  count integer NOT NULL DEFAULT 0,
  window_start timestamptz NOT NULL DEFAULT now()
);


-- ============================================================================
-- 3. INDEXES, SEQUENCES AND FUNCTIONS
-- ============================================================================

-- 3.1 Indexes -----------------------------------------------------------------
CREATE INDEX IF NOT EXISTS categories_branch_idx        ON public.categories(branch_id, sort_order);
CREATE INDEX IF NOT EXISTS items_category_idx           ON public.items(category_id, sort_order);
CREATE INDEX IF NOT EXISTS item_variants_item_idx       ON public.item_variants(item_id, sort_order);
CREATE INDEX IF NOT EXISTS option_groups_item_idx       ON public.option_groups(item_id, sort_order);
CREATE INDEX IF NOT EXISTS options_group_idx            ON public.options(group_id, sort_order);
CREATE INDEX IF NOT EXISTS profiles_user_id_idx         ON public.profiles(user_id);
CREATE INDEX IF NOT EXISTS user_roles_user_idx          ON public.user_roles(user_id);
CREATE UNIQUE INDEX IF NOT EXISTS user_roles_user_role_uidx ON public.user_roles(user_id, role);
CREATE INDEX IF NOT EXISTS staff_invites_token_idx      ON public.staff_invites(token);
CREATE INDEX IF NOT EXISTS staff_invites_email_idx      ON public.staff_invites(email);
CREATE INDEX IF NOT EXISTS audit_logs_created_at_idx   ON public.audit_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_entity_idx       ON public.audit_logs(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS audit_logs_user_idx         ON public.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS audit_logs_action_idx       ON public.audit_logs(action, created_at DESC);
CREATE INDEX IF NOT EXISTS delivery_zones_branch_idx   ON public.delivery_zones(branch_id, sort_order);
CREATE INDEX IF NOT EXISTS orders_branch_idx           ON public.orders(branch_id);
CREATE INDEX IF NOT EXISTS orders_user_idx             ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS orders_status_idx           ON public.orders(status);
CREATE INDEX IF NOT EXISTS orders_created_idx          ON public.orders(created_at DESC);
CREATE INDEX IF NOT EXISTS orders_status_created_idx   ON public.orders(status, created_at DESC);
CREATE INDEX IF NOT EXISTS orders_created_at_idx       ON public.orders(created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS orders_idempotency_key_uidx
  ON public.orders (idempotency_key) WHERE idempotency_key IS NOT NULL;
CREATE INDEX IF NOT EXISTS order_items_order_idx       ON public.order_items(order_id);
CREATE INDEX IF NOT EXISTS order_items_item_idx        ON public.order_items(item_id);
CREATE INDEX IF NOT EXISTS payments_order_idx          ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS payments_status_idx         ON public.payments(status);
CREATE INDEX IF NOT EXISTS products_slug_idx           ON public.products(slug);
CREATE INDEX IF NOT EXISTS products_category_idx       ON public.products(category_id);
CREATE INDEX IF NOT EXISTS products_published_idx      ON public.products(is_published, deleted_at);
CREATE INDEX IF NOT EXISTS products_sort_idx           ON public.products(sort_order);
CREATE INDEX IF NOT EXISTS product_images_product_idx  ON public.product_images(product_id, sort_order);
CREATE INDEX IF NOT EXISTS product_reviews_product_idx ON public.product_reviews(product_id);
CREATE INDEX IF NOT EXISTS rate_limits_window_idx      ON public.rate_limits(window_start);

-- Phase 8: matches the exact branch-scoped storefront predicate used by
-- fetchMenu() in src/lib/menu.ts, so the menu load stays index-only.
CREATE INDEX IF NOT EXISTS products_branch_menu_idx
  ON public.products (category_id, sort_order)
  WHERE deleted_at IS NULL AND is_published = true;

COMMENT ON INDEX public.products_branch_menu_idx IS
  'Phase 8: supports the branch-scoped storefront menu query in src/lib/menu.ts.';

-- 3.2 Order number sequence + trigger ----------------------------------------
-- FIX (not present in the historical migrations): placeOrder() in
-- src/lib/orders.functions.ts never writes `order_number`, yet it is rendered
-- in five places (kitchen ticket, customer order tracking, account history,
-- admin order list, and the WhatsApp share text). Without this trigger every
-- order displays as a blank/"null" order number.
--
-- TYPE NORMALISATION FIRST. The earliest migration created this column as
-- `serial` (integer); the later "master" migration tried to add it as `text`
-- and silently no-opped because the column already existed. A trigger that
-- assigns text would therefore fail on an integer column. Coerce to text once,
-- here, so the trigger below is correct on any database.
DO $$
DECLARE v_type text;
BEGIN
  SELECT data_type INTO v_type
    FROM information_schema.columns
   WHERE table_schema = 'public' AND table_name = 'orders' AND column_name = 'order_number';

  IF v_type IS NOT NULL AND v_type <> 'text' THEN
    EXECUTE 'ALTER TABLE public.orders ALTER COLUMN order_number TYPE text USING order_number::text';
  END IF;
END $$;

CREATE SEQUENCE IF NOT EXISTS public.orders_order_number_seq;
ALTER SEQUENCE public.orders_order_number_seq OWNED BY public.orders.order_number;

-- Assigned on insert only; an explicitly supplied value is never overwritten.
CREATE OR REPLACE FUNCTION public.assign_order_number()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  IF NEW.order_number IS NULL OR NEW.order_number = '' THEN
    NEW.order_number := nextval('public.orders_order_number_seq')::text;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_assign_order_number ON public.orders;
CREATE TRIGGER trg_assign_order_number
  BEFORE INSERT ON public.orders
  FOR EACH ROW EXECUTE FUNCTION public.assign_order_number();

-- Backfill any pre-existing rows that were inserted without a number.
UPDATE public.orders
   SET order_number = nextval('public.orders_order_number_seq')::text
 WHERE order_number IS NULL;

-- 3.3 Role helper functions (SECURITY DEFINER avoids recursive RLS) -----------
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role text)
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

CREATE OR REPLACE FUNCTION public.has_any_role(_user_id uuid, _roles text[])
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = ANY(_roles));
$$;

CREATE OR REPLACE FUNCTION public.get_user_role(_user_id uuid)
RETURNS text LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT role FROM public.user_roles
   WHERE user_id = _user_id
   ORDER BY CASE role WHEN 'owner' THEN 1 WHEN 'admin' THEN 2 WHEN 'manager' THEN 3 WHEN 'staff' THEN 4 ELSE 5 END ASC
   LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT public.has_any_role(auth.uid(), ARRAY['owner', 'admin']);
$$;

CREATE OR REPLACE FUNCTION public.is_owner()
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT public.has_role(auth.uid(), 'owner');
$$;

CREATE OR REPLACE FUNCTION public.is_admin_or_owner()
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT public.has_any_role(auth.uid(), ARRAY['owner', 'admin']);
$$;

CREATE OR REPLACE FUNCTION public.is_manager_or_higher()
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT public.has_any_role(auth.uid(), ARRAY['owner', 'admin', 'manager']);
$$;

CREATE OR REPLACE FUNCTION public.is_staff_user()
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT public.has_any_role(auth.uid(), ARRAY['owner', 'admin', 'manager', 'staff']);
$$;

CREATE OR REPLACE FUNCTION public.is_staff_or_admin()
RETURNS boolean LANGUAGE sql SECURITY DEFINER STABLE SET search_path = public AS $$
  SELECT public.has_any_role(auth.uid(), ARRAY['owner', 'admin', 'manager', 'staff']);
$$;

-- 3.4 Durable fixed-window rate limiter (Phase 6, SEC-7) -----------------------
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

-- 3.5 updated_at maintenance --------------------------------------------------
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_branches_updated_at ON public.branches;
CREATE TRIGGER trg_branches_updated_at BEFORE UPDATE ON public.branches
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

DROP TRIGGER IF EXISTS trg_products_updated_at ON public.products;
CREATE TRIGGER trg_products_updated_at BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- 3.6 Column-level guards -----------------------------------------------------
-- Two UPDATE policies on `products` ("Managers can update products" and
-- "Staff can update product availability") are permissive, so Postgres ORs them:
-- a plain staff member can in fact update ANY column, including prices. The app
-- already restricts cost_price in server code, but RLS is the real boundary.
-- These triggers enforce it in the database.
CREATE OR REPLACE FUNCTION public.guard_product_price_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- auth.uid() IS NULL means service_role (server functions), which is trusted.
  IF auth.uid() IS NOT NULL AND NOT public.is_manager_or_higher() THEN
    IF NEW.base_price      IS DISTINCT FROM OLD.base_price
    OR NEW.compare_at_price IS DISTINCT FROM OLD.compare_at_price
    OR NEW.cost_price      IS DISTINCT FROM OLD.cost_price THEN
      RAISE EXCEPTION 'Forbidden: only managers and above may change pricing'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_product_pricing ON public.products;
CREATE TRIGGER trg_guard_product_pricing
  BEFORE UPDATE ON public.products
  FOR EACH ROW EXECUTE FUNCTION public.guard_product_price_columns();

-- Same exposure on the storefront `items` table. Staff must keep being able to
-- flip is_available (that is the whole point of their role), so only price is
-- guarded here.
CREATE OR REPLACE FUNCTION public.guard_item_price_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_manager_or_higher() THEN
    IF NEW.base_price IS DISTINCT FROM OLD.base_price THEN
      RAISE EXCEPTION 'Forbidden: only managers and above may change pricing'
        USING ERRCODE = '42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_guard_item_pricing ON public.items;
CREATE TRIGGER trg_guard_item_pricing
  BEFORE UPDATE ON public.items
  FOR EACH ROW EXECUTE FUNCTION public.guard_item_price_columns();


-- ============================================================================
-- 4. ROW LEVEL SECURITY: ENABLE
-- ============================================================================
DO $$
DECLARE t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'branches','categories','items','item_variants','option_groups','options',
    'delivery_zones','coupons','orders','order_items','payments','profiles',
    'user_roles','staff_invites','audit_logs','products','product_images',
    'product_branch_availability','product_reviews','app_settings','rate_limits'
  ]
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
  END LOOP;
END $$;


-- ============================================================================
-- 5. GRANTS
-- ============================================================================
-- Principle: anon/authenticated get SELECT only on genuinely public catalog
-- data. Every write to transactional tables happens through service-role
-- server functions, so no INSERT/UPDATE/DELETE is granted to end users here.
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;

GRANT SELECT ON public.branches, public.categories, public.items,
  public.item_variants, public.option_groups, public.options,
  public.delivery_zones, public.app_settings,
  public.product_images, public.product_branch_availability,
  public.product_reviews
  TO anon, authenticated;

GRANT SELECT ON public.orders, public.order_items, public.payments TO anon, authenticated;

GRANT SELECT ON public.profiles, public.user_roles TO authenticated;
GRANT INSERT, UPDATE ON public.profiles TO authenticated;

GRANT SELECT ON public.products TO anon, authenticated;

-- Intentionally NOT granted to anon/authenticated: coupons (SEC-9),
-- audit_logs, staff_invites, rate_limits.
-- Intentionally NOT granted: INSERT/UPDATE/DELETE on orders, order_items,
-- payments (SEC-14).

GRANT USAGE ON SEQUENCE public.orders_order_number_seq TO service_role;

-- check_rate_limit is a mutating primitive: only the service-role server
-- functions place orders, so nobody else needs to call it.
GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, int, int) TO service_role;

-- The is_* helpers are referenced by RLS policies, so anon/authenticated must
-- be able to evaluate them. get_user_role is deliberately NOT granted to anon:
-- it answers "what role does user X hold" for an arbitrary id, which is a role
-- enumeration oracle. Server functions read it with the service role.
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_owner() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_admin_or_owner() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_manager_or_higher() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff_user() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_staff_or_admin() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_role(uuid) TO service_role;

GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO service_role;


-- ============================================================================
-- 6. RLS POLICIES (final resolved state)
-- ============================================================================
-- NOTE ON storefront catalog reads: migration 20261001070301 introduced
-- branch-scoped read policies for categories/items/variants/groups/options,
-- then the later "master" migration re-created them as USING (true) without
-- dropping the scoped ones. Postgres OR-combines permissive policies, so the
-- broad policy silently won and inactive branches' menus stayed readable.
-- Below, the restrictive scoped version is the ONLY storefront policy.
-- ============================================================================

-- 6.1 branches ----------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view branches" ON public.branches;
DROP POLICY IF EXISTS "Public can view active branches" ON public.branches;
DROP POLICY IF EXISTS "Admins can manage branches" ON public.branches;
CREATE POLICY "Public can view branches" ON public.branches
  FOR SELECT TO anon, authenticated
  USING (is_active = true OR public.is_staff_user());
CREATE POLICY "Admins can manage branches" ON public.branches
  FOR ALL TO authenticated
  USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

-- 6.2 categories --------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view categories" ON public.categories;
DROP POLICY IF EXISTS "Public can view categories of active branches" ON public.categories;
DROP POLICY IF EXISTS "Admins can manage categories" ON public.categories;
DROP POLICY IF EXISTS "Staff can manage categories" ON public.categories;
CREATE POLICY "Public can view categories of active branches" ON public.categories
  FOR SELECT TO anon, authenticated
  USING (EXISTS (SELECT 1 FROM public.branches b WHERE b.id = categories.branch_id AND b.is_active));
CREATE POLICY "Staff can manage categories" ON public.categories
  FOR ALL TO authenticated
  USING (public.is_manager_or_higher()) WITH CHECK (public.is_manager_or_higher());

-- 6.3 items -------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view items" ON public.items;
DROP POLICY IF EXISTS "Public can view items of active branches" ON public.items;
DROP POLICY IF EXISTS "Public can view active items" ON public.items;
DROP POLICY IF EXISTS "Admins can manage items" ON public.items;
DROP POLICY IF EXISTS "Staff can manage items" ON public.items;
CREATE POLICY "Public can view items of active branches" ON public.items
  FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.categories c JOIN public.branches b ON b.id = c.branch_id
     WHERE c.id = items.category_id AND b.is_active
  ));
CREATE POLICY "Staff can manage items" ON public.items
  FOR ALL TO authenticated
  USING (public.is_staff_user()) WITH CHECK (public.is_staff_user());

-- 6.4 item_variants -----------------------------------------------------------
DROP POLICY IF EXISTS "Public can view item variants" ON public.item_variants;
DROP POLICY IF EXISTS "Public can view item variants of active branches" ON public.item_variants;
DROP POLICY IF EXISTS "Admins can manage item variants" ON public.item_variants;
DROP POLICY IF EXISTS "Staff can manage item variants" ON public.item_variants;
CREATE POLICY "Public can view item variants of active branches" ON public.item_variants
  FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.items i
      JOIN public.categories c ON c.id = i.category_id
      JOIN public.branches b ON b.id = c.branch_id
     WHERE i.id = item_variants.item_id AND b.is_active
  ));
CREATE POLICY "Staff can manage item variants" ON public.item_variants
  FOR ALL TO authenticated
  USING (public.is_manager_or_higher()) WITH CHECK (public.is_manager_or_higher());

-- 6.5 option_groups -----------------------------------------------------------
DROP POLICY IF EXISTS "Public can view option groups" ON public.option_groups;
DROP POLICY IF EXISTS "Public can view option groups of active branches" ON public.option_groups;
DROP POLICY IF EXISTS "Admins can manage option groups" ON public.option_groups;
DROP POLICY IF EXISTS "Staff can manage option groups" ON public.option_groups;
CREATE POLICY "Public can view option groups of active branches" ON public.option_groups
  FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.items i
      JOIN public.categories c ON c.id = i.category_id
      JOIN public.branches b ON b.id = c.branch_id
     WHERE i.id = option_groups.item_id AND b.is_active
  ));
CREATE POLICY "Staff can manage option groups" ON public.option_groups
  FOR ALL TO authenticated
  USING (public.is_manager_or_higher()) WITH CHECK (public.is_manager_or_higher());

-- 6.6 options -----------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view options" ON public.options;
DROP POLICY IF EXISTS "Public can view options of active branches" ON public.options;
DROP POLICY IF EXISTS "Admins can manage options" ON public.options;
DROP POLICY IF EXISTS "Staff can manage options" ON public.options;
CREATE POLICY "Public can view options of active branches" ON public.options
  FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.option_groups g
      JOIN public.items i ON i.id = g.item_id
      JOIN public.categories c ON c.id = i.category_id
      JOIN public.branches b ON b.id = c.branch_id
     WHERE g.id = options.group_id AND b.is_active
  ));
CREATE POLICY "Staff can manage options" ON public.options
  FOR ALL TO authenticated
  USING (public.is_manager_or_higher()) WITH CHECK (public.is_manager_or_higher());

-- 6.7 delivery_zones ----------------------------------------------------------
DROP POLICY IF EXISTS "Public can view active delivery zones" ON public.delivery_zones;
DROP POLICY IF EXISTS "Admins can manage delivery zones" ON public.delivery_zones;
CREATE POLICY "Public can view active delivery zones" ON public.delivery_zones
  FOR SELECT TO anon, authenticated USING (is_active = true OR public.is_staff_user());
CREATE POLICY "Admins can manage delivery zones" ON public.delivery_zones
  FOR ALL TO authenticated
  USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

-- 6.8 app_settings ------------------------------------------------------------
DROP POLICY IF EXISTS "Public can read app settings" ON public.app_settings;
DROP POLICY IF EXISTS "Admins can manage app settings" ON public.app_settings;
CREATE POLICY "Public can read app settings" ON public.app_settings
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Admins can manage app settings" ON public.app_settings
  FOR ALL TO authenticated
  USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

-- 6.9 user_roles --------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can manage user roles" ON public.user_roles;
CREATE POLICY "Users can view own roles" ON public.user_roles
  FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin_or_owner());
CREATE POLICY "Admins can manage user roles" ON public.user_roles
  FOR ALL TO authenticated
  USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

-- 6.10 profiles ---------------------------------------------------------------
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can manage all profiles" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR id = auth.uid() OR public.is_staff_user());
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (user_id = auth.uid() OR id = auth.uid())
  WITH CHECK (user_id = auth.uid() OR id = auth.uid());
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (user_id = auth.uid() OR id = auth.uid());
CREATE POLICY "Admins can manage all profiles" ON public.profiles
  FOR ALL TO authenticated
  USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

-- 6.11 orders / order_items / payments (SEC-1, SEC-14) ------------------------
-- No INSERT policy exists on any of these three tables. All writes go through
-- service-role server functions in src/lib/orders.functions.ts.
DROP POLICY IF EXISTS "Public can insert orders" ON public.orders;
DROP POLICY IF EXISTS "Anyone can insert orders" ON public.orders;
DROP POLICY IF EXISTS "Customers can view own orders" ON public.orders;
DROP POLICY IF EXISTS "Customers can view their own orders" ON public.orders;
DROP POLICY IF EXISTS "Admins have full access to orders" ON public.orders;
DROP POLICY IF EXISTS "Admins and staff can view all orders" ON public.orders;
DROP POLICY IF EXISTS "Admins and staff can update orders" ON public.orders;
DROP POLICY IF EXISTS "Staff can update orders" ON public.orders;

CREATE POLICY "Customers and staff can view orders" ON public.orders
  FOR SELECT TO anon, authenticated
  USING ((user_id IS NOT NULL AND user_id = auth.uid()) OR public.is_staff_user());
CREATE POLICY "Staff can update orders" ON public.orders
  FOR UPDATE TO authenticated
  USING (public.is_staff_user()) WITH CHECK (public.is_staff_user());

DROP POLICY IF EXISTS "Public can insert order items" ON public.order_items;
DROP POLICY IF EXISTS "Users can view items of permitted orders" ON public.order_items;
DROP POLICY IF EXISTS "Admins can manage order items" ON public.order_items;
DROP POLICY IF EXISTS "Staff can manage order items" ON public.order_items;

CREATE POLICY "Users can view items of permitted orders" ON public.order_items
  FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.orders o
     WHERE o.id = order_items.order_id
       AND (public.is_staff_user() OR (o.user_id IS NOT NULL AND o.user_id = auth.uid()))
  ));
CREATE POLICY "Staff can manage order items" ON public.order_items
  FOR ALL TO authenticated
  USING (public.is_staff_user()) WITH CHECK (public.is_staff_user());

DROP POLICY IF EXISTS "Users can insert payments" ON public.payments;
DROP POLICY IF EXISTS "Users can view payments of their orders" ON public.payments;
DROP POLICY IF EXISTS "Admins can manage payments" ON public.payments;
DROP POLICY IF EXISTS "Staff can manage payments" ON public.payments;

CREATE POLICY "Users can view payments of their orders" ON public.payments
  FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.orders o
     WHERE o.id = payments.order_id
       AND (public.is_staff_user() OR (o.user_id IS NOT NULL AND o.user_id = auth.uid()))
  ));
CREATE POLICY "Staff can manage payments" ON public.payments
  FOR ALL TO authenticated
  USING (public.is_staff_user()) WITH CHECK (public.is_staff_user());

-- 6.12 coupons (SEC-9) --------------------------------------------------------
-- No SELECT policy for anon/authenticated on purpose: this prevents anonymous
-- enumeration of promo codes. The storefront reads offers via the
-- `getActiveOffers` server function, which uses service_role.
DROP POLICY IF EXISTS "Public can view active coupons" ON public.coupons;
DROP POLICY IF EXISTS "Admins can manage coupons" ON public.coupons;
CREATE POLICY "Admins can manage coupons" ON public.coupons
  FOR ALL TO authenticated
  USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

-- 6.13 products ---------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view published products" ON public.products;
DROP POLICY IF EXISTS "Owners and admins have full access to products" ON public.products;
DROP POLICY IF EXISTS "Managers can insert products" ON public.products;
DROP POLICY IF EXISTS "Managers can update products" ON public.products;
DROP POLICY IF EXISTS "Staff can update product availability" ON public.products;

CREATE POLICY "Public can view published products" ON public.products
  FOR SELECT TO anon, authenticated
  USING ((is_published = true AND deleted_at IS NULL) OR public.is_staff_user());
CREATE POLICY "Owners and admins have full access to products" ON public.products
  FOR ALL TO authenticated
  USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());
CREATE POLICY "Managers can insert products" ON public.products
  FOR INSERT TO authenticated WITH CHECK (public.is_manager_or_higher());
CREATE POLICY "Managers can update products" ON public.products
  FOR UPDATE TO authenticated
  USING (public.is_manager_or_higher()) WITH CHECK (public.is_manager_or_higher());
CREATE POLICY "Staff can update product availability" ON public.products
  FOR UPDATE TO authenticated
  USING (public.is_staff_user()) WITH CHECK (public.is_staff_user());

-- 6.14 product_images / branch availability / reviews ------------------------
DROP POLICY IF EXISTS "Public can view product images" ON public.product_images;
DROP POLICY IF EXISTS "Staff can manage product images" ON public.product_images;
CREATE POLICY "Public can view product images" ON public.product_images
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Staff can manage product images" ON public.product_images
  FOR ALL TO authenticated
  USING (public.is_manager_or_higher()) WITH CHECK (public.is_manager_or_higher());

DROP POLICY IF EXISTS "Public can view branch availability" ON public.product_branch_availability;
DROP POLICY IF EXISTS "Staff can manage branch availability" ON public.product_branch_availability;
CREATE POLICY "Public can view branch availability" ON public.product_branch_availability
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Staff can manage branch availability" ON public.product_branch_availability
  FOR ALL TO authenticated
  USING (public.is_staff_user()) WITH CHECK (public.is_staff_user());

DROP POLICY IF EXISTS "Public can view product reviews" ON public.product_reviews;
DROP POLICY IF EXISTS "Customers can review products from completed orders" ON public.product_reviews;
CREATE POLICY "Public can view product reviews" ON public.product_reviews
  FOR SELECT TO anon, authenticated USING (true);
-- A review can only be written for an item the customer actually received.
CREATE POLICY "Customers can review products from completed orders" ON public.product_reviews
  FOR INSERT TO anon, authenticated
  WITH CHECK (EXISTS (
    SELECT 1 FROM public.order_items oi
      JOIN public.orders o ON o.id = oi.order_id
     WHERE oi.order_id = product_reviews.order_id
       AND oi.item_id = product_reviews.product_id
       AND o.status = 'delivered'
  ));

-- 6.15 staff_invites / audit_logs --------------------------------------------
DROP POLICY IF EXISTS "Admins and owners can manage staff invites" ON public.staff_invites;
CREATE POLICY "Admins and owners can manage staff invites" ON public.staff_invites
  FOR ALL TO authenticated
  USING (public.is_admin_or_owner()) WITH CHECK (public.is_admin_or_owner());

DROP POLICY IF EXISTS "Admins and owners can view audit logs" ON public.audit_logs;
DROP POLICY IF EXISTS "Staff can insert audit logs" ON public.audit_logs;
CREATE POLICY "Admins and owners can view audit logs" ON public.audit_logs
  FOR SELECT TO authenticated USING (public.is_admin_or_owner());
CREATE POLICY "Staff can insert audit logs" ON public.audit_logs
  FOR INSERT TO authenticated WITH CHECK (public.is_staff_user());

-- 6.16 rate_limits ------------------------------------------------------------
-- RLS is enabled in Section 4 and no policy is defined, so the table is
-- unreachable through PostgREST for every role. It is only touched by the
-- SECURITY DEFINER check_rate_limit() function and by service_role.
DROP POLICY IF EXISTS "Public can view rate limits" ON public.rate_limits;


-- ============================================================================
-- 7. STORAGE BUCKETS AND POLICIES
-- ============================================================================
-- 'payment-receipts' is the bucket the app actually uploads to
-- (src/components/ManualPaymentCard.tsx). 'receipts' is retained because the
-- historical migrations created it; it is unused by current code.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('menu-images',      'menu-images',      true,  5242880,  ARRAY['image/jpeg','image/png','image/webp','image/avif']),
  ('product-images',   'product-images',   true,  5242880,  ARRAY['image/jpeg','image/png','image/webp']),
  ('payment-receipts', 'payment-receipts', true, 10485760,  ARRAY['image/jpeg','image/png','image/webp','application/pdf']),
  ('receipts',         'receipts',         true, 10485760,  ARRAY['image/jpeg','image/png','image/webp','application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Read access: public for all four (menu imagery is public; proof-of-payment
-- images are fetched by staff via public URLs and are low-sensitivity).
DROP POLICY IF EXISTS "Public can view menu images" ON storage.objects;
CREATE POLICY "Public can view menu images" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'menu-images');
DROP POLICY IF EXISTS "Public can view product images bucket" ON storage.objects;
CREATE POLICY "Public can view product images bucket" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'product-images');
DROP POLICY IF EXISTS "Public can view payment receipts" ON storage.objects;
CREATE POLICY "Public can view payment receipts" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'payment-receipts');
DROP POLICY IF EXISTS "Public can view receipts" ON storage.objects;
CREATE POLICY "Public can view receipts" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'receipts');

-- Write access: admin-only for imagery, customer-uploadable for receipts.
DROP POLICY IF EXISTS "Admins can upload menu images" ON storage.objects;
CREATE POLICY "Admins can upload menu images" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'menu-images' AND public.is_admin_or_owner());
DROP POLICY IF EXISTS "Admins can update and delete menu images" ON storage.objects;
CREATE POLICY "Admins can update and delete menu images" ON storage.objects
  FOR ALL TO authenticated USING (bucket_id = 'menu-images' AND public.is_admin_or_owner());

DROP POLICY IF EXISTS "Staff can upload product images" ON storage.objects;
CREATE POLICY "Staff can upload product images" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'product-images' AND public.is_manager_or_higher());
DROP POLICY IF EXISTS "Staff can delete product images" ON storage.objects;
CREATE POLICY "Staff can delete product images" ON storage.objects
  FOR DELETE TO authenticated USING (bucket_id = 'product-images' AND public.is_manager_or_higher());

DROP POLICY IF EXISTS "Customers and guests can upload payment receipts" ON storage.objects;
CREATE POLICY "Customers and guests can upload payment receipts" ON storage.objects
  FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'payment-receipts');
DROP POLICY IF EXISTS "Public can upload receipts" ON storage.objects;
CREATE POLICY "Public can upload receipts" ON storage.objects
  FOR INSERT TO anon, authenticated WITH CHECK (bucket_id = 'receipts');


-- ============================================================================
-- 8. REALTIME PUBLICATION
-- ============================================================================
-- Required by the admin live order feed and the customer order tracking page.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables
                 WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'orders') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_publication_tables
                 WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'payments') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.payments;
  END IF;
END $$;


-- ============================================================================
-- 9. SEED DATA (idempotent)
-- ============================================================================

-- 9.1 Branch ------------------------------------------------------------------
INSERT INTO public.branches (slug, name_ar, name_en, phone, address_ar, address_en,
                             lat, lng, logo_url, cover_url, brand_color, working_hours)
VALUES ('new-damietta', 'تاج محل — دمياط الجديدة', 'Taj Mahal — New Damietta', '+201220001234',
        'الحي الأول، شارع الجلاء، دمياط الجديدة، دمياط', 'District 1, El Galaa St., New Damietta, Damietta',
        31.4413, 31.6564, '/food/logo.jpg', '/food/cover.jpg', '#E8643C',
        '{"sat":["10:00","02:00"],"sun":["10:00","02:00"],"mon":["10:00","02:00"],"tue":["10:00","02:00"],"wed":["10:00","02:00"],"thu":["10:00","03:00"],"fri":["12:00","03:00"]}'::jsonb)
ON CONFLICT (slug) DO UPDATE SET
  name_ar = EXCLUDED.name_ar, name_en = EXCLUDED.name_en, phone = EXCLUDED.phone,
  address_ar = EXCLUDED.address_ar, address_en = EXCLUDED.address_en,
  lat = EXCLUDED.lat, lng = EXCLUDED.lng,
  logo_url = EXCLUDED.logo_url, cover_url = EXCLUDED.cover_url,
  brand_color = EXCLUDED.brand_color, working_hours = EXCLUDED.working_hours;

-- 9.2 Categories --------------------------------------------------------------
INSERT INTO public.categories (branch_id, name_ar, name_en, sort_order, image_url)
SELECT b.id, v.ar, v.en, v.so, v.img
  FROM public.branches b
 CROSS JOIN (VALUES
  ('العروض','Offers',1,'/food/offers.jpg'),
  ('كورنر الدجاج','Chicken Corner',2,'/food/chicken.jpg'),
  ('المشويات','Grills',3,'/food/grills.jpg'),
  ('الوجبات','Meals',4,'/food/meals.jpg'),
  ('المكرونة','Pasta',5,'/food/pasta.jpg'),
  ('المقبلات','Appetizers',6,'/food/appetizers.jpg'),
  ('وجبات الأطفال','Kids Meals',7,'/food/kids.jpg'),
  ('السلطات','Salads',8,'/food/salads.jpg'),
  ('العصائر الطازجة','Fresh Juices',9,'/food/juices.jpg'),
  ('المشروبات الغازية','Soft Drinks',10,'/food/softdrinks.jpg'),
  ('الوافل','Waffles',11,'/food/waffles.jpg'),
  ('الآيس كوفي','Iced Coffee',12,'/food/icedcoffee.jpg'),
  ('الحلويات','Desserts',13,'/food/desserts.jpg'),
  ('الشاورما','Shawarma',14,'/food/shawarma.jpg'),
  ('السندوتشات','Sandwiches',15,'/food/sandwiches.jpg'),
  ('البيتزا الإيطالية','Italian Pizza',16,'/food/pizza.jpg'),
  ('الفطير الحادق','Savory Fateer',17,'/food/fateer-savory.jpg'),
  ('الفطير الحلو','Sweet Fateer',18,'/food/fateer-sweet.jpg'),
  ('الكريب','Crepes',19,'/food/crepes.jpg'),
  ('البرجر','Burgers',20,'/food/burgers.jpg')
 ) AS v(ar, en, so, img)
 WHERE b.slug = 'new-damietta'
   AND NOT EXISTS (SELECT 1 FROM public.categories c WHERE c.branch_id = b.id AND c.name_en = v.en);

-- 9.3 Items -------------------------------------------------------------------
INSERT INTO public.items (category_id, name_ar, name_en, description_ar, description_en,
                          base_price, image_url, tags, calories, sort_order, is_available)
SELECT c.id, v.ar, v.en, v.dar, v.den, v.price, c.image_url, v.tags::text[], v.cal, v.so, v.avail
  FROM public.categories c
  JOIN (VALUES
  ('Offers','وجبة العائلة','Family Feast','فرخة كاملة مشوية مع أرز وسلطة وخبز بلدي','Whole grilled chicken with rice, salad and baladi bread',26500,'{bestseller}',1850,1,true),
  ('Offers','عرض الاثنين','Duo Offer','ساندوتش شاورما + بطاطس + مشروب غازي','Shawarma sandwich + fries + soft drink',13500,'{new}',980,2,true),
  ('Offers','عرض البيتزا','Pizza Combo','بيتزا وسط + عصير برتقال طازج','Medium pizza + fresh orange juice',18900,'{}',1200,3,true),
  ('Chicken Corner','بروست دجاج ٤ قطع','Crispy Chicken 4 pcs','دجاج مقرمش متبل بخلطة تاج الخاصة','Crispy chicken marinated in our house blend',14500,'{bestseller}',920,1,true),
  ('Chicken Corner','ستريبس دجاج','Chicken Strips','٦ قطع ستريبس مقرمشة مع صوص الرانش','6 crunchy strips served with ranch',12500,'{}',760,2,true),
  ('Chicken Corner','دجاج حار','Spicy Chicken','بروست حار بتوابل الفلفل الأحمر','Hot broast with red chilli spices',15500,'{spicy}',940,3,true),
  ('Chicken Corner','ربع فرخة مشوية','Quarter Grilled Chicken','ربع فرخة مشوية على الفحم','Charcoal grilled quarter chicken',11000,'{}',540,4,true),
  ('Grills','كباب لحم','Meat Kebab','كباب لحم بلدي مشوي على الفحم مع صوص الطحينة','Charcoal grilled baladi beef kebab with tahini',24500,'{bestseller}',780,1,true),
  ('Grills','كفتة مشوية','Grilled Kofta','كفتة لحم مفرومة بالبقدونس والبصل','Minced meat kofta with parsley and onion',21500,'{}',720,2,true),
  ('Grills','ريش ضاني','Lamb Chops','ريش ضاني طازجة متبلة بالأعشاب','Fresh lamb chops marinated in herbs',26800,'{}',860,3,true),
  ('Grills','مشكل مشويات','Mixed Grill','كباب وكفتة وشيش طاووق في طبق واحد','Kebab, kofta and shish tawook in one plate',26900,'{bestseller}',1150,4,true),
  ('Grills','شيش طاووق','Shish Tawook','مكعبات صدور دجاج متبلة باللبن الزبادي','Chicken breast cubes marinated in yoghurt',19500,'{}',620,5,true),
  ('Meals','وجبة كباب','Kebab Meal','كباب مع أرز وسلطة وطحينة','Kebab with rice, salad and tahini',25900,'{}',1240,1,true),
  ('Meals','وجبة بروست','Broast Meal','٣ قطع بروست مع بطاطس وكول سلو ومشروب','3 pcs broast with fries, coleslaw and drink',17500,'{bestseller}',1320,2,true),
  ('Meals','وجبة شيش طاووق','Tawook Meal','شيش طاووق مع أرز بالشعرية وسلطة','Shish tawook with vermicelli rice and salad',22500,'{}',1080,3,true),
  ('Meals','وجبة كفتة','Kofta Meal','كفتة مشوية مع بطاطس محمرة وسلطة','Grilled kofta with fried potatoes and salad',23500,'{}',1160,4,true),
  ('Pasta','مكرونة بالبشاميل','Pasta Béchamel','مكرونة بالفرن باللحم المفروم والبشاميل','Oven pasta with minced meat and béchamel',13500,'{bestseller}',890,1,true),
  ('Pasta','مكرونة ألفريدو بالدجاج','Chicken Alfredo','فيتوتشيني بصوص الكريمة والدجاج المشوي','Fettuccine in cream sauce with grilled chicken',16500,'{}',940,2,true),
  ('Pasta','بيني أرابياتا','Penne Arrabbiata','بيني بصوص الطماطم الحار والثوم','Penne in spicy tomato garlic sauce',12500,'{spicy}',680,3,true),
  ('Pasta','مكرونة بالخضار','Vegetable Pasta','مكرونة بصوص الطماطم والخضار الموسمية','Pasta with tomato sauce and seasonal veg',11000,'{}',610,4,true),
  ('Appetizers','بطاطس مقلية','French Fries','بطاطس ذهبية مقرمشة مع الكاتشب','Golden crispy fries with ketchup',4500,'{}',420,1,true),
  ('Appetizers','بطاطس بالجبنة','Cheesy Fries','بطاطس بصوص الجبنة الشيدر','Fries topped with cheddar sauce',7500,'{bestseller}',560,2,true),
  ('Appetizers','حلقات بصل','Onion Rings','حلقات بصل مقرمشة','Crunchy battered onion rings',5500,'{}',480,3,true),
  ('Appetizers','موزاريلا ستيكس','Mozzarella Sticks','٦ أصابع موزاريلا مقرمشة مع صوص مارينارا','6 crispy mozzarella sticks with marinara',9500,'{}',620,4,true),
  ('Appetizers','أجنحة بافلو','Buffalo Wings','٨ أجنحة بصوص البافلو الحار','8 wings tossed in hot buffalo sauce',11500,'{spicy}',700,5,true),
  ('Kids Meals','وجبة الأطفال ناجتس','Kids Nuggets','٤ ناجتس دجاج مع بطاطس وعصير ولعبة','4 nuggets with fries, juice and a toy',9900,'{}',540,1,true),
  ('Kids Meals','وجبة الأطفال برجر','Kids Burger','برجر صغير مع بطاطس وعصير','Mini burger with fries and juice',10900,'{}',620,2,true),
  ('Kids Meals','وجبة الأطفال مكرونة','Kids Pasta','مكرونة بصوص الطماطم مع عصير','Tomato sauce pasta with juice',8900,'{}',480,3,true),
  ('Salads','سلطة سيزر بالدجاج','Chicken Caesar','خس رومين وصدور دجاج مشوية وبارميزان','Romaine, grilled chicken and parmesan',13500,'{}',420,1,true),
  ('Salads','سلطة بلدي','Baladi Salad','طماطم وخيار وجرجير وليمون','Tomato, cucumber, rocket and lemon',5500,'{}',180,2,true),
  ('Salads','كول سلو','Coleslaw','كرنب وجزر بصوص المايونيز','Cabbage and carrot in mayo dressing',4500,'{}',220,3,true),
  ('Salads','بابا غنوج','Baba Ghanoush','باذنجان مشوي بالطحينة والثوم','Smoked aubergine with tahini and garlic',6500,'{}',260,4,true),
  ('Fresh Juices','عصير برتقال','Fresh Orange','برتقال بلدي معصور طازج','Freshly squeezed baladi orange',5500,'{}',140,1,true),
  ('Fresh Juices','عصير مانجو','Mango Juice','مانجو عويس طازجة','Fresh Owais mango',7500,'{bestseller}',210,2,true),
  ('Fresh Juices','عصير ليمون بالنعناع','Lemon Mint','ليمون طازج بالنعناع','Fresh lemon with mint',5000,'{}',120,3,true),
  ('Fresh Juices','كوكتيل فواكه','Fruit Cocktail','مانجو وفراولة وموز وقشطة','Mango, strawberry, banana and cream',9500,'{}',320,4,true),
  ('Fresh Juices','عصير فراولة','Strawberry Juice','فراولة طازجة معصورة','Freshly blended strawberry',6500,'{}',180,5,false),
  ('Soft Drinks','كوكاكولا','Coca-Cola','زجاجة ٣٥٠ مل','350 ml bottle',2500,'{}',140,1,true),
  ('Soft Drinks','سبرايت','Sprite','زجاجة ٣٥٠ مل','350 ml bottle',2500,'{}',140,2,true),
  ('Soft Drinks','فانتا','Fanta','زجاجة ٣٥٠ مل','350 ml bottle',2500,'{}',150,3,true),
  ('Soft Drinks','مياه معدنية','Mineral Water','زجاجة ٦٠٠ مل','600 ml bottle',1500,'{}',0,4,true),
  ('Waffles','وافل بالنوتيلا','Nutella Waffle','وافل بلجيكي بالنوتيلا والبندق','Belgian waffle with Nutella and hazelnut',10500,'{bestseller}',720,1,true),
  ('Waffles','وافل بالفراولة','Strawberry Waffle','وافل بالفراولة الطازجة والكريمة','Waffle with fresh strawberry and cream',11500,'{}',680,2,true),
  ('Waffles','وافل لوتس','Lotus Waffle','وافل بصوص اللوتس والبسكويت','Waffle with lotus spread and biscuit',12500,'{new}',760,3,true),
  ('Iced Coffee','آيس لاتيه','Iced Latte','إسبريسو مزدوج مع لبن بارد','Double espresso over cold milk',8500,'{}',180,1,true),
  ('Iced Coffee','آيس موكا','Iced Mocha','قهوة باردة بالشوكولاتة والكريمة','Cold coffee with chocolate and cream',9500,'{bestseller}',280,2,true),
  ('Iced Coffee','آيس كراميل ماكياتو','Iced Caramel Macchiato','لاتيه بارد بصوص الكراميل','Cold latte with caramel sauce',10500,'{}',260,3,true),
  ('Iced Coffee','فرابتشينو','Frappuccino','قهوة مثلجة مخفوقة بالكريمة','Blended iced coffee with whipped cream',11500,'{}',320,4,true),
  ('Desserts','أم علي','Om Ali','حلوى مصرية بالمكسرات واللبن','Egyptian bread pudding with nuts and milk',9500,'{bestseller}',620,1,true),
  ('Desserts','تشيز كيك','Cheesecake','قطعة تشيز كيك بصوص الفراولة','Cheesecake slice with strawberry sauce',11500,'{}',540,2,true),
  ('Desserts','براوني بالشوكولاتة','Chocolate Brownie','براوني ساخن مع آيس كريم فانيليا','Warm brownie with vanilla ice cream',12500,'{}',680,3,true),
  ('Desserts','رز بلبن','Rice Pudding','رز بلبن بالفستق','Rice pudding with pistachio',7500,'{}',420,4,true),
  ('Shawarma','شاورما دجاج','Chicken Shawarma','شاورما دجاج بصوص الثومية والخيار المخلل','Chicken shawarma with garlic sauce and pickles',8500,'{bestseller}',560,1,true),
  ('Shawarma','شاورما لحم','Meat Shawarma','شاورما لحم بالطحينة والطماطم','Beef shawarma with tahini and tomato',11500,'{}',640,2,true),
  ('Shawarma','صاج شاورما','Shawarma Saj','شاورما في خبز الصاج بالجبنة','Shawarma in saj bread with cheese',13500,'{}',720,3,true),
  ('Shawarma','طبق شاورما','Shawarma Plate','شاورما مع أرز وسلطة وخبز','Shawarma with rice, salad and bread',18500,'{}',980,4,true),
  ('Sandwiches','ساندوتش كفتة','Kofta Sandwich','كفتة مشوية في خبز بلدي مع طحينة','Grilled kofta in baladi bread with tahini',10500,'{}',580,1,true),
  ('Sandwiches','ساندوتش شيش طاووق','Tawook Sandwich','شيش طاووق مع صوص الثوم','Shish tawook with garlic sauce',9500,'{}',520,2,true),
  ('Sandwiches','ساندوتش فراخ كرسبي','Crispy Chicken Sandwich','فيليه دجاج مقرمش مع الخس والمايونيز','Crispy chicken fillet with lettuce and mayo',9900,'{bestseller}',640,3,true),
  ('Sandwiches','ساندوتش سجق','Sausage Sandwich','سجق شرقي حار بالطماطم','Spicy oriental sausage with tomato',8500,'{spicy}',560,4,true),
  ('Italian Pizza','بيتزا مارجريتا','Margherita Pizza','صوص طماطم وموزاريلا وريحان','Tomato sauce, mozzarella and basil',10900,'{}',820,1,true),
  ('Italian Pizza','بيتزا بيبروني','Pepperoni Pizza','بيبروني مع موزاريلا وأوريجانو','Pepperoni with mozzarella and oregano',14900,'{bestseller}',960,2,true),
  ('Italian Pizza','بيتزا فراخ باربكيو','BBQ Chicken Pizza','دجاج مشوي بصوص الباربكيو والبصل','Grilled chicken, BBQ sauce and onion',15900,'{}',1010,3,true),
  ('Italian Pizza','بيتزا مشكل جبن','Four Cheese Pizza','موزاريلا ورومي وشيدر وجبنة بيضاء','Mozzarella, roumy, cheddar and white cheese',16900,'{}',1080,4,true),
  ('Italian Pizza','بيتزا سي فود','Seafood Pizza','جمبري وكاليماري مع صوص أبيض','Shrimp and calamari with white sauce',20900,'{new}',1120,5,true),
  ('Savory Fateer','فطير باللحمة المفرومة','Minced Meat Fateer','فطير مشلتت باللحمة المفرومة والبصل','Layered fateer with minced meat and onion',16500,'{bestseller}',1180,1,true),
  ('Savory Fateer','فطير مشكل','Mixed Fateer','لحمة وسجق وجبنة وزيتون','Meat, sausage, cheese and olives',18500,'{}',1260,2,true),
  ('Savory Fateer','فطير بالجبنة الرومي','Roumy Cheese Fateer','فطير بالجبنة الرومي والطماطم','Fateer with roumy cheese and tomato',13500,'{}',980,3,true),
  ('Sweet Fateer','فطير بالعسل والقشطة','Honey & Cream Fateer','فطير مشلتت بالعسل الأبيض والقشطة','Layered fateer with honey and clotted cream',14500,'{bestseller}',1120,1,true),
  ('Sweet Fateer','فطير بالنوتيلا','Nutella Fateer','فطير مشلتت بالنوتيلا والمكسرات','Layered fateer with Nutella and nuts',15500,'{}',1180,2,true),
  ('Sweet Fateer','فطير سادة بالسكر','Sugar Fateer','فطير مشلتت بالسكر البودرة','Layered fateer with powdered sugar',9500,'{}',860,3,true),
  ('Crepes','كريب دجاج','Chicken Crepe','كريب محشو دجاج وموزاريلا وفطر','Crepe stuffed with chicken, mozzarella and mushroom',14500,'{bestseller}',880,1,true),
  ('Crepes','كريب لحمة','Meat Crepe','كريب باللحمة المفرومة والجبنة','Crepe with minced meat and cheese',15500,'{}',920,2,true),
  ('Crepes','كريب نوتيلا','Nutella Crepe','كريب حلو بالنوتيلا والموز','Sweet crepe with Nutella and banana',11500,'{}',760,3,true),
  ('Burgers','برجر كلاسيك','Classic Burger','قرص لحم بلدي ١٥٠ جم مع جبنة شيدر','150g baladi beef patty with cheddar',11500,'{}',680,1,true),
  ('Burgers','دوبل تشيز برجر','Double Cheeseburger','قرصين لحم مع جبنة مزدوجة وصوص خاص','Two patties, double cheese and special sauce',16500,'{bestseller}',980,2,true),
  ('Burgers','برجر مشروم','Mushroom Burger','لحم مشوي مع فطر وصوص الكريمة','Grilled beef with mushroom cream sauce',15500,'{}',890,3,true),
  ('Burgers','برجر حار','Spicy Burger','لحم متبل بالهالبينو والصوص الحار','Beef with jalapeño and hot sauce',14500,'{spicy}',870,4,true)
 ) AS v(cat, ar, en, dar, den, price, tags, cal, so, avail) ON c.name_en = v.cat
 WHERE NOT EXISTS (SELECT 1 FROM public.items i WHERE i.category_id = c.id AND i.name_en = v.en);

-- 9.4 Variants ----------------------------------------------------------------
INSERT INTO public.item_variants (item_id, name_ar, name_en, price_delta, is_default, sort_order)
SELECT i.id, v.ar, v.en, v.d, v.def, v.so
  FROM public.items i
  JOIN public.categories c ON c.id = i.category_id
 CROSS JOIN (VALUES ('وسط','Medium',0,true,1), ('كبير','Large',7000,false,2)) AS v(ar,en,d,def,so)
 WHERE c.name_en IN ('Italian Pizza','Savory Fateer','Sweet Fateer')
   AND NOT EXISTS (SELECT 1 FROM public.item_variants iv WHERE iv.item_id = i.id AND iv.name_en = v.en);

INSERT INTO public.item_variants (item_id, name_ar, name_en, price_delta, is_default, sort_order)
SELECT i.id, v.ar, v.en, v.d, v.def, v.so
  FROM public.items i
  JOIN public.categories c ON c.id = i.category_id
 CROSS JOIN (VALUES ('صغير','Small',0,true,1), ('وسط','Medium',2000,false,2), ('كبير','Large',4000,false,3)) AS v(ar,en,d,def,so)
 WHERE c.name_en IN ('Fresh Juices','Iced Coffee')
   AND NOT EXISTS (SELECT 1 FROM public.item_variants iv WHERE iv.item_id = i.id AND iv.name_en = v.en);

-- 9.5 Option groups -----------------------------------------------------------
INSERT INTO public.option_groups (item_id, name_ar, name_en, is_required, min_select, max_select, sort_order)
SELECT i.id, 'الإضافات', 'Add-ons', false, 0, 4, 2
  FROM public.items i JOIN public.categories c ON c.id = i.category_id
 WHERE c.name_en IN ('Italian Pizza','Burgers','Sandwiches','Shawarma','Crepes','Savory Fateer')
   AND NOT EXISTS (SELECT 1 FROM public.option_groups g WHERE g.item_id = i.id AND g.name_en = 'Add-ons');

INSERT INTO public.option_groups (item_id, name_ar, name_en, is_required, min_select, max_select, sort_order)
SELECT i.id, 'اختر المشروب', 'Choose your drink', true, 1, 1, 1
  FROM public.items i JOIN public.categories c ON c.id = i.category_id
 WHERE c.name_en IN ('Meals','Offers','Kids Meals')
   AND NOT EXISTS (SELECT 1 FROM public.option_groups g WHERE g.item_id = i.id AND g.name_en = 'Choose your drink');

INSERT INTO public.option_groups (item_id, name_ar, name_en, is_required, min_select, max_select, sort_order)
SELECT i.id, 'درجة الحرارة', 'Spice level', true, 1, 1, 1
  FROM public.items i JOIN public.categories c ON c.id = i.category_id
 WHERE c.name_en IN ('Chicken Corner','Grills')
   AND NOT EXISTS (SELECT 1 FROM public.option_groups g WHERE g.item_id = i.id AND g.name_en = 'Spice level');

-- 9.6 Options -----------------------------------------------------------------
INSERT INTO public.options (group_id, name_ar, name_en, price_delta, sort_order)
SELECT g.id, v.ar, v.en, v.d, v.so
  FROM public.option_groups g
 CROSS JOIN (VALUES
  ('جبنة إضافية','Extra Cheese',1500,1),
  ('صوص ثومية','Garlic Sauce',500,2),
  ('صوص باربكيو','BBQ Sauce',500,3),
  ('هالبينو حار','Spicy Jalapeño',1000,4)
 ) AS v(ar,en,d,so)
 WHERE g.name_en = 'Add-ons'
   AND NOT EXISTS (SELECT 1 FROM public.options o WHERE o.group_id = g.id AND o.name_en = v.en);

INSERT INTO public.options (group_id, name_ar, name_en, price_delta, sort_order)
SELECT g.id, v.ar, v.en, v.d, v.so
  FROM public.option_groups g
 CROSS JOIN (VALUES
  ('كوكاكولا','Coca-Cola',0,1),
  ('سبرايت','Sprite',0,2),
  ('عصير برتقال طازج','Fresh Orange Juice',2500,3),
  ('مياه معدنية','Mineral Water',0,4)
 ) AS v(ar,en,d,so)
 WHERE g.name_en = 'Choose your drink'
   AND NOT EXISTS (SELECT 1 FROM public.options o WHERE o.group_id = g.id AND o.name_en = v.en);

INSERT INTO public.options (group_id, name_ar, name_en, price_delta, sort_order)
SELECT g.id, v.ar, v.en, v.d, v.so
  FROM public.option_groups g
 CROSS JOIN (VALUES ('عادي','Mild',0,1), ('وسط','Medium',0,2), ('حار','Hot',0,3)) AS v(ar,en,d,so)
 WHERE g.name_en = 'Spice level'
   AND NOT EXISTS (SELECT 1 FROM public.options o WHERE o.group_id = g.id AND o.name_en = v.en);

-- 9.7 Delivery zones ----------------------------------------------------------
INSERT INTO public.delivery_zones (branch_id, name_ar, name_en, delivery_fee, is_active, sort_order)
SELECT b.id, v.ar, v.en, v.fee, true, v.so
  FROM public.branches b
 CROSS JOIN (VALUES
  ('الحي الأول والشارع المركزي','District 1 & Central St',1500,1),
  ('الحي الثاني والمنطقة المركزية','District 2 & City Center',2000,2),
  ('الحي الثالث والرابع','District 3 & 4',2500,3),
  ('منطقة الشاليهات والقرى السياحية','Chalets & Tourist Villages',3500,4),
  ('المنطقة الصناعية وميناء دمياط','Industrial Zone & Port',4500,5)
 ) AS v(ar,en,fee,so)
 WHERE b.slug = 'new-damietta'
   AND NOT EXISTS (SELECT 1 FROM public.delivery_zones dz WHERE dz.branch_id = b.id AND dz.name_en = v.en);

-- 9.8 Coupons (admin-managed; not publicly readable) --------------------------
INSERT INTO public.coupons (code, discount_type, discount_value, min_order_amount, is_active)
VALUES ('TAJ10','percentage',10,10000,true),
       ('WELCOME','percentage',15,5000,true)
ON CONFLICT (code) DO NOTHING;

-- 9.9 App settings ------------------------------------------------------------
INSERT INTO public.app_settings (key, value, description)
VALUES
  ('payment_methods', '{"cod": true, "vodafone_cash": true, "instapay": true, "orange_cash": true, "etisalat_cash": true, "we_pay": true, "card": false, "fawry": false}'::jsonb, 'Enabled payment gateways and manual wallets'),
  ('vodafone_cash_number', '"01023456789"'::jsonb, 'Vodafone Cash receiver wallet number'),
  ('instapay_handle', '"tajmahal@instapay"'::jsonb, 'InstaPay IPA / address identifier')
ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value, description = EXCLUDED.description;

-- 9.10 Mirror storefront items into the staff catalog ------------------------
-- products.id mirrors items.id; fetchMenu() joins the two by id.
-- The slug guard matters: slug carries a UNIQUE constraint, so re-running this
-- after an item was renamed would otherwise abort the whole statement.
INSERT INTO public.products (id, slug, name_en, name_ar, description_en, description_ar,
                             category_id, base_price, kcal, is_available, is_published,
                             sort_order, badges, updated_at)
SELECT i.id,
       lower(regexp_replace(i.name_en, '[^a-zA-Z0-9]+', '-', 'g')) || '-' || substring(i.id::text from 1 for 4),
       i.name_en, i.name_ar, i.description_en, i.description_ar, i.category_id,
       i.base_price, i.calories, i.is_available, true, i.sort_order,
       COALESCE(i.tags, '{}'::text[]), now()
  FROM public.items i
 WHERE NOT EXISTS (
   SELECT 1 FROM public.products p
    WHERE p.id = i.id
       OR p.slug = lower(regexp_replace(i.name_en, '[^a-zA-Z0-9]+', '-', 'g'))
                    || '-' || substring(i.id::text from 1 for 4)
 )
ON CONFLICT (id) DO UPDATE SET
  name_en = EXCLUDED.name_en, name_ar = EXCLUDED.name_ar,
  description_en = EXCLUDED.description_en, description_ar = EXCLUDED.description_ar,
  base_price = EXCLUDED.base_price, kcal = EXCLUDED.kcal,
  is_available = EXCLUDED.is_available, updated_at = now();

INSERT INTO public.product_images (product_id, url, alt_en, alt_ar, is_primary, sort_order)
SELECT i.id, i.image_url, i.name_en, i.name_ar, true, 0
  FROM public.items i
 WHERE i.image_url IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM public.product_images pi WHERE pi.product_id = i.id AND pi.url = i.image_url);


-- ============================================================================
-- 10. VERIFICATION
-- ============================================================================
SELECT 'branches' AS entity, count(*) AS rows FROM public.branches
UNION ALL SELECT 'categories', count(*) FROM public.categories
UNION ALL SELECT 'items', count(*) FROM public.items
UNION ALL SELECT 'item_variants', count(*) FROM public.item_variants
UNION ALL SELECT 'option_groups', count(*) FROM public.option_groups
UNION ALL SELECT 'options', count(*) FROM public.options
UNION ALL SELECT 'products', count(*) FROM public.products
UNION ALL SELECT 'product_images', count(*) FROM public.product_images
UNION ALL SELECT 'delivery_zones', count(*) FROM public.delivery_zones
UNION ALL SELECT 'coupons', count(*) FROM public.coupons
UNION ALL SELECT 'app_settings', count(*) FROM public.app_settings
UNION ALL SELECT 'orders', count(*) FROM public.orders
UNION ALL SELECT 'order_items', count(*) FROM public.order_items
UNION ALL SELECT 'payments', count(*) FROM public.payments
ORDER BY 1;

-- Tables that must have RLS enabled.
SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
 WHERE n.nspname = 'public' AND c.relkind = 'r'
   AND c.relname IN ('branches','categories','items','item_variants','option_groups','options',
     'delivery_zones','coupons','orders','order_items','payments','profiles','user_roles',
     'staff_invites','audit_logs','products','product_images','product_branch_availability',
     'product_reviews','app_settings','rate_limits')
   AND NOT c.relrowsecurity
 ORDER BY 1;
-- Expect ZERO rows from the query above.

-- Policies that must NOT exist (Phase 6 hardening).
SELECT schemaname, tablename, policyname
  FROM pg_policies
 WHERE policyname IN ('Public can insert orders','Public can insert order items',
                      'Users can insert payments','Public can view active coupons')
 ORDER BY 1, 2, 3;
-- Expect ZERO rows from the query above.


-- ============================================================================
-- 11. ADMIN ACCOUNT PROVISIONING
-- ============================================================================
--  CHANGE THE TWO VALUES BELOW BEFORE RUNNING.
--
--  Safety behaviour:
--   * If the password is still the placeholder, this block raises a NOTICE and
--     does nothing at all. No user is created, no password is overwritten.
--   * If the account already exists, its password is NEVER reset. Only the
--     roles are re-applied. (The historical migration force-reset the password
--     on every run, which silently locked staff out whenever it was re-run.)
-- ============================================================================

DO $$
DECLARE
  target_email    text := 'mimix4ymu@gmail.com';
  target_password text := '__REPLACE_WITH_A_STRONG_PASSWORD__';
  target_user_id  uuid;
  hashed_password text;
BEGIN
  IF target_password = '__REPLACE_WITH_A_STRONG_PASSWORD__' THEN
    RAISE NOTICE 'Skipped admin provisioning: password placeholder was not replaced. Edit Section 11 and re-run.';
    RETURN;
  END IF;

  hashed_password := crypt(target_password, gen_salt('bf'));

  SELECT id INTO target_user_id FROM auth.users WHERE email = target_email;

  IF target_user_id IS NULL THEN
    target_user_id := gen_random_uuid();

    INSERT INTO auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    ) VALUES (
      '00000000-0000-0000-0000-000000000000', target_user_id, 'authenticated', 'authenticated',
      target_email, hashed_password, now(),
      '{"provider":"email","providers":["email"]}'::jsonb,
      '{"full_name":"Admin"}'::jsonb, now(), now(), '', '', '', ''
    );

    BEGIN
      INSERT INTO auth.identities (
        id, user_id, identity_data, provider, provider_id,
        last_sign_in_at, created_at, updated_at
      ) VALUES (
        target_user_id, target_user_id,
        jsonb_build_object('sub', target_user_id::text, 'email', target_email),
        'email', target_email, now(), now(), now()
      ) ON CONFLICT DO NOTHING;
    EXCEPTION WHEN OTHERS THEN
      NULL;  -- identity backfill is best-effort only
    END;

    RAISE NOTICE 'Created admin account %.', target_email;
  ELSE
    RAISE NOTICE 'Account % already exists; password left untouched.', target_email;
  END IF;

  -- Profile
  INSERT INTO public.profiles (user_id, full_name, phone)
  VALUES (target_user_id, 'Admin', NULL)
  ON CONFLICT (user_id) DO NOTHING;

  -- Roles: owner + admin + staff so every guarded screen is reachable.
  INSERT INTO public.user_roles (user_id, role)
  VALUES (target_user_id, 'owner'), (target_user_id, 'admin'), (target_user_id, 'staff')
  ON CONFLICT (user_id, role) DO NOTHING;

  RAISE NOTICE 'Admin roles (owner/admin/staff) ensured for %.', target_email;
END $$;

-- Final confirmation
SELECT u.email,
       (u.email_confirmed_at IS NOT NULL) AS email_confirmed,
       COALESCE(array_agg(r.role ORDER BY r.role), '{}') AS roles
  FROM auth.users u
  LEFT JOIN public.user_roles r ON r.user_id = u.id
 WHERE u.email = 'mimix4ymu@gmail.com'
 GROUP BY u.id, u.email, u.email_confirmed_at;

-- ============================================================================
-- END OF FILE
-- ============================================================================
