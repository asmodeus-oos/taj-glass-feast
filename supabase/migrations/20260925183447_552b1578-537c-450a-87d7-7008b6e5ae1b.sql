CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number serial NOT NULL,
  branch_id uuid NOT NULL REFERENCES public.branches(id),
  order_type text NOT NULL CHECK (order_type IN ('delivery','pickup','dinein')),
  customer_name text NOT NULL,
  phone text NOT NULL,
  area text,
  address text,
  notes text,
  promo_code text,
  subtotal integer NOT NULL,
  delivery_fee integer NOT NULL DEFAULT 0,
  discount integer NOT NULL DEFAULT 0,
  total integer NOT NULL,
  status text NOT NULL DEFAULT 'received',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  item_id uuid REFERENCES public.items(id),
  name_ar text NOT NULL,
  name_en text NOT NULL,
  variant_ar text,
  variant_en text,
  options_ar text[] NOT NULL DEFAULT '{}',
  options_en text[] NOT NULL DEFAULT '{}',
  quantity integer NOT NULL CHECK (quantity > 0),
  unit_price integer NOT NULL,
  notes text
);
GRANT ALL ON public.orders TO service_role;
GRANT ALL ON public.order_items TO service_role;
GRANT USAGE ON SEQUENCE public.orders_order_number_seq TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;