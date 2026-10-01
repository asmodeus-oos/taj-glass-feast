export type Branch = {
  id: string;
  slug: string;
  name_ar: string;
  name_en: string;
  phone: string | null;
  address_ar: string | null;
  address_en: string | null;
  lat: number | null;
  lng: number | null;
  logo_url: string | null;
  cover_url: string | null;
  brand_color: string | null;
  working_hours: Record<string, [string, string]>;
  is_active: boolean;
};

export type Option = {
  id: string;
  group_id: string;
  name_ar: string;
  name_en: string;
  price_delta: number;
  sort_order: number;
};

export type OptionGroup = {
  id: string;
  item_id: string;
  name_ar: string;
  name_en: string;
  is_required: boolean;
  min_select: number;
  max_select: number;
  sort_order: number;
  options: Option[];
};

export type Variant = {
  id: string;
  item_id: string;
  name_ar: string;
  name_en: string;
  price_delta: number;
  is_default: boolean;
  sort_order: number;
};

export type Item = {
  id: string;
  category_id: string;
  name_ar: string;
  name_en: string;
  description_ar: string | null;
  description_en: string | null;
  base_price: number;
  image_url: string | null;
  is_available: boolean;
  tags: string[];
  calories: number | null;
  sort_order: number;
  item_variants: Variant[];
  option_groups: OptionGroup[];
};

export type Category = {
  id: string;
  branch_id: string;
  name_ar: string;
  name_en: string;
  sort_order: number;
  image_url: string | null;
  items: Item[];
};
