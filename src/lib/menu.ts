import { queryOptions } from "@tanstack/react-query";

import { supabase } from "@/integrations/supabase/client";
import type { Branch, Category, Item } from "./types";

const ITEM_SELECT = `
  id, category_id, name_ar, name_en, description_ar, description_en, base_price,
  image_url, is_available, tags, calories, sort_order,
  item_variants ( id, item_id, name_ar, name_en, price_delta, is_default, sort_order ),
  option_groups ( id, item_id, name_ar, name_en, is_required, min_select, max_select, sort_order,
    options ( id, group_id, name_ar, name_en, price_delta, sort_order ) )
`;

export async function fetchBranch(slug: string): Promise<Branch> {
  const { data, error } = await supabase.from("branches").select("*").eq("slug", slug).maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("branch-not-found");
  return data as unknown as Branch;
}

export async function fetchMenu(branchId: string): Promise<Category[]> {
  const { data, error } = await supabase
    .from("categories")
    .select(`id, branch_id, name_ar, name_en, sort_order, image_url, items ( ${ITEM_SELECT} )`)
    .eq("branch_id", branchId)
    .order("sort_order", { ascending: true });
  if (error) throw error;

  return ((data ?? []) as unknown as Category[]).map((category) => ({
    ...category,
    items: [...(category.items ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((item) => ({
        ...item,
        item_variants: [...(item.item_variants ?? [])].sort((a, b) => a.sort_order - b.sort_order),
        option_groups: [...(item.option_groups ?? [])]
          .sort((a, b) => a.sort_order - b.sort_order)
          .map((group) => ({
            ...group,
            options: [...(group.options ?? [])].sort((a, b) => a.sort_order - b.sort_order),
          })),
      })),
  }));
}

export const branchQuery = (slug: string) =>
  queryOptions({
    queryKey: ["branch", slug],
    queryFn: () => fetchBranch(slug),
    staleTime: 5 * 60_000,
  });

export const menuQuery = (branchId: string | undefined) =>
  queryOptions({
    queryKey: ["menu", branchId],
    queryFn: () => fetchMenu(branchId!),
    enabled: Boolean(branchId),
    staleTime: 5 * 60_000,
  });

/** Flattens the menu into a searchable list of items with their category. */
export function flattenItems(menu: Category[] | undefined) {
  return (menu ?? []).flatMap((category) =>
    category.items.map((item) => ({ item, category })),
  );
}

export function bestsellers(menu: Category[] | undefined): Item[] {
  return flattenItems(menu)
    .filter(({ item }) => item.tags.includes("bestseller") && item.is_available)
    .map(({ item }) => item)
    .slice(0, 10);
}
