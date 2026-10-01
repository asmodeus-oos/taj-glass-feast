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

/** Columns the storefront actually renders. Avoids `select("*")` on every branch load. */
const BRANCH_SELECT =
  "id, slug, name_ar, name_en, phone, address_ar, address_en, lat, lng, logo_url, cover_url, brand_color, working_hours, is_active";

export async function fetchBranch(slug: string): Promise<Branch> {
  const { data, error } = await supabase
    .from("branches")
    .select(BRANCH_SELECT)
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new Error("branch-not-found");
  return data as unknown as Branch;
}

export async function fetchMenu(branchId: string): Promise<Category[]> {
  const catRes = await supabase
    .from("categories")
    .select(`id, branch_id, name_ar, name_en, sort_order, image_url, items ( ${ITEM_SELECT} )`)
    .eq("branch_id", branchId)
    .order("sort_order", { ascending: true });

  if (catRes.error) throw catRes.error;

  const categories = (catRes.data ?? []) as unknown as Category[];

  // Only enrich products that belong to this branch's categories. Previously
  // this fetched every published product across all branches and then threw
  // away everything not on this branch.
  const categoryIds = categories.map((c) => c.id);
  if (categoryIds.length === 0) return [];

  const prodRes = await supabase
    .from("products" as any)
    .select(
      "id, compare_at_price, kcal, protein_g, carbs_g, fat_g, serving_size, allergens, dietary_tags, spice_level, prep_time_min, badges, initial_rating, initial_rating_count, product_images(url, is_primary, sort_order)",
    )
    .is("deleted_at", null)
    .eq("is_published", true)
    .in("category_id", categoryIds);

  const productsMap = new Map<string, any>();
  if (prodRes.error) throw prodRes.error;
  if (prodRes.data) {
    for (const p of prodRes.data as any[]) {
      productsMap.set(p.id, p);
    }
  }

  return categories.map((category) => ({
    ...category,
    items: [...(category.items ?? [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((item) => {
        const prod = productsMap.get(item.id);
        const gallery = prod?.product_images
          ? [...prod.product_images]
              .sort((a: any, b: any) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
              .map((img: any) => img.url)
          : undefined;

        return {
          ...item,
          compare_at_price: prod?.compare_at_price ?? undefined,
          allergens: prod?.allergens ?? [],
          dietary_tags: prod?.dietary_tags ?? [],
          spice_level: prod?.spice_level ?? 0,
          prep_time_min: prod?.prep_time_min ?? 15,
          protein_g: prod?.protein_g ? Number(prod.protein_g) : null,
          carbs_g: prod?.carbs_g ? Number(prod.carbs_g) : null,
          fat_g: prod?.fat_g ? Number(prod.fat_g) : null,
          serving_size: prod?.serving_size ?? null,
          rating: prod?.initial_rating ? Number(prod.initial_rating) : undefined,
          review_count: prod?.initial_rating_count ?? undefined,
          gallery_images:
            gallery && gallery.length > 0 ? gallery : item.image_url ? [item.image_url] : [],
          item_variants: [...(item.item_variants ?? [])].sort(
            (a, b) => a.sort_order - b.sort_order,
          ),
          option_groups: [...(item.option_groups ?? [])]
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((group) => ({
              ...group,
              options: [...(group.options ?? [])].sort((a, b) => a.sort_order - b.sort_order),
            })),
        };
      }),
  }));
}

export const branchQuery = (slug: string) =>
  queryOptions({
    queryKey: ["branch", slug],
    queryFn: () => fetchBranch(slug),
    staleTime: 5 * 60_000,
  });

export async function fetchBranches(): Promise<Branch[]> {
  const { data, error } = await supabase
    .from("branches")
    .select(BRANCH_SELECT)
    .eq("is_active", true)
    .order("name_en", { ascending: true });
  if (error) throw error;
  return (data ?? []) as unknown as Branch[];
}

export const branchesQuery = () =>
  queryOptions({
    queryKey: ["branches"],
    queryFn: fetchBranches,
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
  return (menu ?? []).flatMap((category) => category.items.map((item) => ({ item, category })));
}

export function bestsellers(menu: Category[] | undefined): Item[] {
  return flattenItems(menu)
    .filter(({ item }) => item.tags.includes("bestseller") && item.is_available)
    .map(({ item }) => item)
    .slice(0, 10);
}
