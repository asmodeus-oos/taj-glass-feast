DROP POLICY "Customers can review products from completed orders" ON public.product_reviews;
REVOKE INSERT ON public.product_reviews FROM anon;
CREATE POLICY "Customers can review products from their own delivered orders" ON public.product_reviews
FOR INSERT TO authenticated
WITH CHECK (
  user_id = auth.uid() AND EXISTS (
    SELECT 1 FROM public.order_items oi JOIN public.orders o ON o.id = oi.order_id
    WHERE oi.order_id = product_reviews.order_id
      AND oi.item_id = product_reviews.product_id
      AND o.status = 'delivered'
      AND o.user_id = auth.uid()
  )
);