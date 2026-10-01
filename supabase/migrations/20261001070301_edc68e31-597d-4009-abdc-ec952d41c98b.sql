DROP POLICY IF EXISTS "Public can view categories of active branches" ON public.categories;
CREATE POLICY "Public can view categories of active branches" ON public.categories
  FOR SELECT TO anon, authenticated USING (
    EXISTS (SELECT 1 FROM public.branches b WHERE b.id = categories.branch_id AND b.is_active)
  );

DROP POLICY IF EXISTS "Public can view items of active branches" ON public.items;
CREATE POLICY "Public can view items of active branches" ON public.items
  FOR SELECT TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.categories c
      JOIN public.branches b ON b.id = c.branch_id
      WHERE c.id = items.category_id AND b.is_active
    )
  );

DROP POLICY IF EXISTS "Public can view item variants of active branches" ON public.item_variants;
CREATE POLICY "Public can view item variants of active branches" ON public.item_variants
  FOR SELECT TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.items i
      JOIN public.categories c ON c.id = i.category_id
      JOIN public.branches b ON b.id = c.branch_id
      WHERE i.id = item_variants.item_id AND b.is_active
    )
  );

DROP POLICY IF EXISTS "Public can view option groups of active branches" ON public.option_groups;
CREATE POLICY "Public can view option groups of active branches" ON public.option_groups
  FOR SELECT TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.items i
      JOIN public.categories c ON c.id = i.category_id
      JOIN public.branches b ON b.id = c.branch_id
      WHERE i.id = option_groups.item_id AND b.is_active
    )
  );

DROP POLICY IF EXISTS "Public can view options of active branches" ON public.options;
CREATE POLICY "Public can view options of active branches" ON public.options
  FOR SELECT TO anon, authenticated USING (
    EXISTS (
      SELECT 1 FROM public.option_groups g
      JOIN public.items i ON i.id = g.item_id
      JOIN public.categories c ON c.id = i.category_id
      JOIN public.branches b ON b.id = c.branch_id
      WHERE g.id = options.group_id AND b.is_active
    )
  );

DROP FUNCTION IF EXISTS public.is_public_branch(uuid);
DROP FUNCTION IF EXISTS public.is_public_category(uuid);
DROP FUNCTION IF EXISTS public.is_public_item(uuid);
DROP FUNCTION IF EXISTS public.is_public_option_group(uuid);