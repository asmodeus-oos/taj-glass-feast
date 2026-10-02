-- Phase 8 — Performance
--
-- fetchMenu now scopes the product enrichment query to the branch's own
-- categories (`category_id in (...)`) instead of loading every published
-- product. The existing single-column indexes (products_category_idx and
-- products_published_idx) cannot serve that combined predicate efficiently:
-- Postgres picks one, then filters the rest. A partial composite index matching
-- the exact storefront predicate keeps the branch menu load index-only.

CREATE INDEX IF NOT EXISTS products_branch_menu_idx
  ON public.products (category_id, sort_order)
  WHERE deleted_at IS NULL AND is_published = true;

COMMENT ON INDEX public.products_branch_menu_idx IS
  'Phase 8: supports the branch-scoped storefront menu query in src/lib/menu.ts (fetchMenu).';
