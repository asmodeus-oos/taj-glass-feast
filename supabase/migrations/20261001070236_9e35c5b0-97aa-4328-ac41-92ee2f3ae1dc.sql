CREATE OR REPLACE FUNCTION public.is_public_branch(_branch_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.branches b WHERE b.id = _branch_id AND b.is_active)
$$;

CREATE OR REPLACE FUNCTION public.is_public_category(_category_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.categories c
    JOIN public.branches b ON b.id = c.branch_id
    WHERE c.id = _category_id AND b.is_active
  )
$$;

CREATE OR REPLACE FUNCTION public.is_public_item(_item_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.items i
    JOIN public.categories c ON c.id = i.category_id
    JOIN public.branches b ON b.id = c.branch_id
    WHERE i.id = _item_id AND b.is_active
  )
$$;

CREATE OR REPLACE FUNCTION public.is_public_option_group(_group_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.option_groups g
    JOIN public.items i ON i.id = g.item_id
    JOIN public.categories c ON c.id = i.category_id
    JOIN public.branches b ON b.id = c.branch_id
    WHERE g.id = _group_id AND b.is_active
  )
$$;

GRANT EXECUTE ON FUNCTION public.is_public_branch(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_public_category(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_public_item(uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_public_option_group(uuid) TO anon, authenticated;

DROP POLICY IF EXISTS "Public can view branches" ON public.branches;
CREATE POLICY "Public can view active branches" ON public.branches
  FOR SELECT TO anon, authenticated USING (is_active);

DROP POLICY IF EXISTS "Public can view categories" ON public.categories;
CREATE POLICY "Public can view categories of active branches" ON public.categories
  FOR SELECT TO anon, authenticated USING (public.is_public_branch(branch_id));

DROP POLICY IF EXISTS "Public can view items" ON public.items;
CREATE POLICY "Public can view items of active branches" ON public.items
  FOR SELECT TO anon, authenticated USING (public.is_public_category(category_id));

DROP POLICY IF EXISTS "Public can view item variants" ON public.item_variants;
CREATE POLICY "Public can view item variants of active branches" ON public.item_variants
  FOR SELECT TO anon, authenticated USING (public.is_public_item(item_id));

DROP POLICY IF EXISTS "Public can view option groups" ON public.option_groups;
CREATE POLICY "Public can view option groups of active branches" ON public.option_groups
  FOR SELECT TO anon, authenticated USING (public.is_public_item(item_id));

DROP POLICY IF EXISTS "Public can view options" ON public.options;
CREATE POLICY "Public can view options of active branches" ON public.options
  FOR SELECT TO anon, authenticated USING (public.is_public_option_group(group_id));