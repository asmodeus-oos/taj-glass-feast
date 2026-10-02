-- Split public policies so visitors never need to run role-check helpers
DROP POLICY IF EXISTS "Public can view branches" ON public.branches;
CREATE POLICY "Public can view active branches" ON public.branches FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "Signed-in can view branches" ON public.branches FOR SELECT TO authenticated USING (is_active = true OR public.is_staff_user());

DROP POLICY IF EXISTS "Public can view active delivery zones" ON public.delivery_zones;
CREATE POLICY "Public can view active delivery zones" ON public.delivery_zones FOR SELECT TO anon USING (is_active = true);
CREATE POLICY "Signed-in can view delivery zones" ON public.delivery_zones FOR SELECT TO authenticated USING (is_active = true OR public.is_staff_user());

DROP POLICY IF EXISTS "Public can view published products" ON public.products;
CREATE POLICY "Public can view published products" ON public.products FOR SELECT TO anon USING (is_published = true AND deleted_at IS NULL);
CREATE POLICY "Signed-in can view products" ON public.products FOR SELECT TO authenticated USING ((is_published = true AND deleted_at IS NULL) OR public.is_staff_user());

DROP POLICY IF EXISTS "Customers and staff can view orders" ON public.orders;
CREATE POLICY "Customers and staff can view orders" ON public.orders FOR SELECT TO authenticated USING ((user_id IS NOT NULL AND user_id = auth.uid()) OR public.is_staff_user());

DROP POLICY IF EXISTS "Users can view items of permitted orders" ON public.order_items;
CREATE POLICY "Users can view items of permitted orders" ON public.order_items FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_items.order_id AND (public.is_staff_user() OR (o.user_id IS NOT NULL AND o.user_id = auth.uid()))));

DROP POLICY IF EXISTS "Users can view payments of their orders" ON public.payments;
CREATE POLICY "Users can view payments of their orders" ON public.payments FOR SELECT TO authenticated USING (EXISTS (SELECT 1 FROM public.orders o WHERE o.id = payments.order_id AND (public.is_staff_user() OR (o.user_id IS NOT NULL AND o.user_id = auth.uid()))));

-- Missing coupon counter used by checkout (server only)
CREATE OR REPLACE FUNCTION public.increment_coupon_usage(coupon_code text)
RETURNS void LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE public.coupons SET used_count = used_count + 1 WHERE upper(code) = upper(coupon_code);
$$;

-- Fixed search path on trigger helpers
ALTER FUNCTION public.assign_order_number() SET search_path = public;
ALTER FUNCTION public.touch_updated_at() SET search_path = public;

-- Visitors can't run any privileged helper
REVOKE EXECUTE ON FUNCTION public.check_rate_limit(text, integer, integer) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.increment_coupon_usage(text) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_item_price_columns() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.guard_product_price_columns() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_user_role(uuid) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_any_role(uuid, text[]) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, text) FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_admin_or_owner() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_manager_or_higher() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_owner() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_staff_or_admin() FROM PUBLIC, anon;
REVOKE EXECUTE ON FUNCTION public.is_staff_user() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(text, integer, integer), public.increment_coupon_usage(text) TO service_role;