import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const productInputSchema = z.object({
  id: z.string().uuid().optional(),
  userId: z.string().uuid(),
  slug: z.string().min(2).max(120),
  sku: z.string().max(50).optional().nullable(),
  name_en: z.string().min(2).max(120),
  name_ar: z.string().min(2).max(120),
  description_en: z.string().max(1000).optional().nullable(),
  description_ar: z.string().max(1000).optional().nullable(),
  category_id: z.string().uuid().optional().nullable(),
  base_price: z.number().int().min(0),
  compare_at_price: z.number().int().min(0).optional().nullable(),
  cost_price: z.number().int().min(0).optional().nullable(),
  kcal: z.number().int().min(0).optional().nullable(),
  protein_g: z.number().min(0).optional().nullable(),
  carbs_g: z.number().min(0).optional().nullable(),
  fat_g: z.number().min(0).optional().nullable(),
  serving_size: z.string().max(60).optional().nullable(),
  allergens: z.array(z.string()).default([]),
  dietary_tags: z.array(z.string()).default([]),
  spice_level: z.number().int().min(0).max(3).default(0),
  prep_time_min: z.number().int().min(1).max(180).default(15),
  badges: z.array(z.string()).default([]),
  is_available: z.boolean().default(true),
  is_published: z.boolean().default(true),
  initial_rating: z.number().min(1).max(5).optional().nullable(),
  initial_rating_count: z.number().int().min(0).default(0),
  images: z
    .array(
      z.object({
        url: z.string(),
        alt_en: z.string().optional().nullable(),
        alt_ar: z.string().optional().nullable(),
        is_primary: z.boolean().default(false),
        sort_order: z.number().int().default(0),
      }),
    )
    .default([]),
  option_groups: z
    .array(
      z.object({
        name_en: z.string().min(1),
        name_ar: z.string().min(1),
        type: z.enum(["single", "multiple"]).default("single"),
        is_required: z.boolean().default(false),
        min_select: z.number().int().default(0),
        max_select: z.number().int().default(1),
        options: z.array(
          z.object({
            name_en: z.string().min(1),
            name_ar: z.string().min(1),
            price_delta: z.number().int().default(0),
            is_default: z.boolean().default(false),
          }),
        ),
      }),
    )
    .default([]),
});

export const getStaffProducts = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) =>
    z
      .object({
        search: z.string().optional(),
        categoryId: z.string().optional(),
        published: z.enum(["all", "published", "draft"]).default("all"),
        availability: z.enum(["all", "available", "sold_out"]).default("all"),
        isTrash: z.boolean().default(false),
        dietaryTag: z.string().optional(),
        page: z.number().int().min(1).default(1),
        pageSize: z.number().int().min(5).max(100).default(20),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let query = supabaseAdmin
      .from("products" as any)
      .select(
        "id, slug, sku, name_en, name_ar, description_en, description_ar, category_id, base_price, compare_at_price, cost_price, kcal, allergens, dietary_tags, spice_level, prep_time_min, badges, is_available, is_published, initial_rating, initial_rating_count, sort_order, deleted_at, updated_at, categories(id, name_en, name_ar), product_images(id, url, is_primary, sort_order)",
        { count: "exact" },
      );

    if (data.isTrash) {
      query = query.not("deleted_at", "is", null);
    } else {
      query = query.is("deleted_at", null);
    }

    if (data.search && data.search.trim()) {
      const s = data.search.trim();
      query = query.or(
        `name_en.ilike.%${s}%,name_ar.ilike.%${s}%,slug.ilike.%${s}%,sku.ilike.%${s}%`,
      );
    }

    if (data.categoryId && data.categoryId !== "all") {
      query = query.eq("category_id", data.categoryId);
    }

    if (data.published === "published") {
      query = query.eq("is_published", true);
    } else if (data.published === "draft") {
      query = query.eq("is_published", false);
    }

    if (data.availability === "available") {
      query = query.eq("is_available", true);
    } else if (data.availability === "sold_out") {
      query = query.eq("is_available", false);
    }

    if (data.dietaryTag && data.dietaryTag !== "all") {
      query = query.contains("dietary_tags", [data.dietaryTag]);
    }

    // Sort order
    query = query
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: false });

    // Pagination
    const from = (data.page - 1) * data.pageSize;
    const to = from + data.pageSize - 1;
    query = query.range(from, to);

    const { data: products, count, error } = await query;
    if (error) {
      console.error("[Staff Products Error]", error);
      throw new Error("Could not load products");
    }

    return {
      products: products || [],
      total: count || 0,
      page: data.page,
      pageSize: data.pageSize,
    };
  });

export const getStaffCategories = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

  const { data: categories, error } = await supabaseAdmin
    .from("categories")
    .select("id, branch_id, name_en, name_ar, sort_order, image_url")
    .order("sort_order", { ascending: true });

  if (error) throw new Error("Could not load categories");
  return categories || [];
});

export const createStaffCategory = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        name_en: z.string().min(2),
        name_ar: z.string().min(2),
        branchSlug: z.string().default("new-damietta"),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: branch } = await supabaseAdmin
      .from("branches")
      .select("id")
      .eq("slug", data.branchSlug)
      .single();

    if (!branch) throw new Error("Branch not found");

    const { data: cat, error } = await supabaseAdmin
      .from("categories")
      .insert({
        branch_id: branch.id,
        name_en: data.name_en,
        name_ar: data.name_ar,
        sort_order: 99,
      })
      .select()
      .single();

    if (error) throw new Error("Failed to create category");
    return cat;
  });

export const saveStaffProduct = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => productInputSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // 1. Check permissions (manager, admin, owner only)
    const { data: roleRows } = await supabaseAdmin
      .from("user_roles" as any)
      .select("role")
      .eq("user_id", data.userId);

    const roles = (roleRows || []).map((r: any) => r.role as string);
    if (!roles.some((r) => ["owner", "admin", "manager"].includes(r))) {
      throw new Error("Forbidden: You do not have permissions to edit products.");
    }

    const isEdit = Boolean(data.id);
    let beforeState: any = null;

    if (isEdit) {
      const { data: existing } = await supabaseAdmin
        .from("products" as any)
        .select("*")
        .eq("id", data.id!)
        .maybeSingle();
      beforeState = existing;
    }

    // 2. Upsert Product Row
    const payload: any = {
      slug: data.slug.toLowerCase().trim(),
      sku: data.sku || null,
      name_en: data.name_en,
      name_ar: data.name_ar,
      description_en: data.description_en || null,
      description_ar: data.description_ar || null,
      category_id: data.category_id || null,
      base_price: data.base_price,
      compare_at_price: data.compare_at_price || null,
      cost_price:
        roles.includes("owner") || roles.includes("admin")
          ? data.cost_price || null
          : beforeState?.cost_price || null,
      kcal: data.kcal || null,
      protein_g: data.protein_g || null,
      carbs_g: data.carbs_g || null,
      fat_g: data.fat_g || null,
      serving_size: data.serving_size || null,
      allergens: data.allergens,
      dietary_tags: data.dietary_tags,
      spice_level: data.spice_level,
      prep_time_min: data.prep_time_min,
      badges: data.badges,
      is_available: data.is_available,
      is_published: data.is_published,
      initial_rating: data.initial_rating || null,
      initial_rating_count: data.initial_rating_count || 0,
      updated_by: data.userId,
      updated_at: new Date().toISOString(),
    };

    if (!isEdit) {
      payload.created_by = data.userId;
    }

    let productResult: any;
    if (isEdit) {
      const { data: updated, error: uErr } = await supabaseAdmin
        .from("products" as any)
        .update(payload)
        .eq("id", data.id!)
        .select()
        .single();
      if (uErr) {
        console.error("[Product Save Error]", uErr);
        throw new Error("Failed to update product");
      }
      productResult = updated;
    } else {
      const { data: inserted, error: iErr } = await supabaseAdmin
        .from("products" as any)
        .insert(payload)
        .select()
        .single();
      if (iErr) {
        console.error("[Product Insert Error]", iErr);
        throw new Error("Failed to create product");
      }
      productResult = inserted;
    }

    const productId = productResult.id;

    // 3. Save Product Images
    if (data.images && data.images.length > 0) {
      await supabaseAdmin
        .from("product_images" as any)
        .delete()
        .eq("product_id", productId);
      await supabaseAdmin.from("product_images" as any).insert(
        data.images.map((img, idx) => ({
          product_id: productId,
          url: img.url,
          alt_en: img.alt_en || data.name_en,
          alt_ar: img.alt_ar || data.name_ar,
          is_primary: img.is_primary ?? idx === 0,
          sort_order: img.sort_order ?? idx,
        })),
      );
    }

    // 4. Save Option Groups & Items
    if (data.option_groups && data.option_groups.length > 0) {
      // Clean up previous option groups for this product
      await supabaseAdmin.from("option_groups").delete().eq("item_id", productId);
      for (let i = 0; i < data.option_groups.length; i++) {
        const og = data.option_groups[i]!;
        const { data: groupRow } = await supabaseAdmin
          .from("option_groups")
          .insert({
            item_id: productId,
            name_en: og.name_en,
            name_ar: og.name_ar,
            is_required: og.is_required,
            min_select: og.min_select,
            max_select: og.max_select,
            sort_order: i,
          })
          .select("id")
          .single();

        if (groupRow && og.options.length > 0) {
          await supabaseAdmin.from("options").insert(
            og.options.map((opt, oIdx) => ({
              group_id: groupRow.id,
              name_en: opt.name_en,
              name_ar: opt.name_ar,
              price_delta: opt.price_delta,
              sort_order: oIdx,
            })),
          );
        }
      }
    }

    // 5. Also synchronize with items table so existing storefront doesn't break
    let catIdToSync = data.category_id;
    if (!catIdToSync) {
      const { data: defaultCat } = await supabaseAdmin
        .from("categories")
        .select("id")
        .limit(1)
        .maybeSingle();
      catIdToSync = defaultCat?.id || null;
    }
    if (catIdToSync) {
      await supabaseAdmin.from("items").upsert({
        id: productId,
        name_en: data.name_en,
        name_ar: data.name_ar,
        description_en: data.description_en || null,
        description_ar: data.description_ar || null,
        category_id: catIdToSync,
        base_price: data.base_price,
        calories: data.kcal || 0,
        image_url: data.images[0]?.url || null,
        tags: data.badges,
        is_available: data.is_available,
      });
    }

    // 6. Record Audit Log
    await supabaseAdmin.from("audit_logs" as any).insert({
      user_id: data.userId,
      action: isEdit ? "update" : "create",
      entity_type: "product",
      entity_id: productId,
      before_state: beforeState,
      after_state: payload,
      created_at: new Date().toISOString(),
    });

    return { success: true, product: productResult };
  });

export const toggleProductAvailability = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        productId: z.string().uuid(),
        isAvailable: z.boolean(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // All staff roles can toggle availability
    const [prodResult, itemResult] = await Promise.allSettled([
      supabaseAdmin
        .from("products" as any)
        .update({ is_available: data.isAvailable, updated_at: new Date().toISOString() })
        .eq("id", data.productId),
      supabaseAdmin
        .from("items")
        .update({ is_available: data.isAvailable })
        .eq("id", data.productId),
    ]);

    // Check if both updates failed
    const prodErr =
      prodResult.status === "rejected" ? prodResult.reason : (prodResult.value as any)?.error;
    const itemErr =
      itemResult.status === "rejected" ? itemResult.reason : (itemResult.value as any)?.error;

    if (prodErr && itemErr) {
      console.error("[Toggle Availability Error]", prodErr, itemErr);
      throw new Error("Could not update product availability.");
    }

    // Non-blocking audit log
    try {
      await supabaseAdmin.from("audit_logs" as any).insert({
        user_id: data.userId,
        action: "toggle_availability",
        entity_type: "product",
        entity_id: data.productId,
        after_state: { is_available: data.isAvailable },
        created_at: new Date().toISOString(),
      });
    } catch {
      // Non-critical audit failure
    }

    return { success: true };
  });

export const softDeleteProduct = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        productId: z.string().uuid(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Only owner and admin can delete products
    const { data: roleRows } = await supabaseAdmin
      .from("user_roles" as any)
      .select("role")
      .eq("user_id", data.userId);

    const roles = (roleRows || []).map((r: any) => r.role as string);
    if (!roles.includes("owner") && !roles.includes("admin")) {
      throw new Error("Forbidden: Only owners and admins can delete products.");
    }

    await Promise.all([
      supabaseAdmin
        .from("products" as any)
        .update({ deleted_at: new Date().toISOString() })
        .eq("id", data.productId),
      supabaseAdmin.from("items").update({ is_available: false }).eq("id", data.productId),
    ]);

    await supabaseAdmin.from("audit_logs" as any).insert({
      user_id: data.userId,
      action: "delete",
      entity_type: "product",
      entity_id: data.productId,
      created_at: new Date().toISOString(),
    });

    return { success: true };
  });

export const restoreProduct = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        productId: z.string().uuid(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    await Promise.all([
      supabaseAdmin
        .from("products" as any)
        .update({ deleted_at: null, updated_at: new Date().toISOString() })
        .eq("id", data.productId),
      supabaseAdmin.from("items").update({ is_available: true }).eq("id", data.productId),
    ]);

    await supabaseAdmin.from("audit_logs" as any).insert({
      user_id: data.userId,
      action: "restore",
      entity_type: "product",
      entity_id: data.productId,
      created_at: new Date().toISOString(),
    });

    return { success: true };
  });

export const permanentDeleteProduct = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        productId: z.string().uuid(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Only owner and admin can permanently delete
    const { data: roleRows } = await supabaseAdmin
      .from("user_roles" as any)
      .select("role")
      .eq("user_id", data.userId);

    const roles = (roleRows || []).map((r: any) => r.role as string);
    if (!roles.includes("owner") && !roles.includes("admin")) {
      throw new Error("Forbidden: Only owners and admins can permanently delete products.");
    }

    await supabaseAdmin
      .from("products" as any)
      .delete()
      .eq("id", data.productId);
    await supabaseAdmin.from("items").delete().eq("id", data.productId);

    await supabaseAdmin.from("audit_logs" as any).insert({
      user_id: data.userId,
      action: "permanent_delete",
      entity_type: "product",
      entity_id: data.productId,
      created_at: new Date().toISOString(),
    });

    return { success: true };
  });

export const bulkUpdateProducts = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        productIds: z.array(z.string().uuid()).min(1),
        action: z.enum(["publish", "unpublish", "available", "sold_out", "archive", "restore"]),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const patch: any = { updated_at: new Date().toISOString() };
    if (data.action === "publish") patch.is_published = true;
    if (data.action === "unpublish") patch.is_published = false;
    if (data.action === "available") patch.is_available = true;
    if (data.action === "sold_out") patch.is_available = false;
    if (data.action === "archive") patch.deleted_at = new Date().toISOString();
    if (data.action === "restore") patch.deleted_at = null;

    await supabaseAdmin
      .from("products" as any)
      .update(patch)
      .in("id", data.productIds);

    await supabaseAdmin.from("audit_logs" as any).insert({
      user_id: data.userId,
      action: `bulk_${data.action}`,
      entity_type: "product",
      after_state: { count: data.productIds.length, action: data.action },
      created_at: new Date().toISOString(),
    });

    return { success: true };
  });

export const getStaffProductDetails = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => z.object({ productId: z.string().uuid() }).parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: product, error } = await supabaseAdmin
      .from("products" as any)
      .select(
        "*, categories(id, name_en, name_ar), product_images(id, url, alt_en, alt_ar, is_primary, sort_order)",
      )
      .eq("id", data.productId)
      .single();

    if (error || !product) {
      throw new Error("Product not found");
    }

    const { data: optionGroups } = await supabaseAdmin
      .from("option_groups")
      .select(
        "id, name_en, name_ar, is_required, min_select, max_select, sort_order, options(id, name_en, name_ar, price_delta, sort_order)",
      )
      .eq("item_id", data.productId)
      .order("sort_order", { ascending: true });

    return {
      product,
      optionGroups: optionGroups || [],
    };
  });

export const uploadStaffProductImage = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        fileName: z.string(),
        fileBase64: z.string(),
        contentType: z.enum(["image/jpeg", "image/png", "image/webp"]),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Verify staff role
    const { data: roleRows } = await supabaseAdmin
      .from("user_roles" as any)
      .select("role")
      .eq("user_id", data.userId);

    const roles = (roleRows || []).map((r: any) => r.role as string);
    if (!roles.some((r) => ["owner", "admin", "manager"].includes(r))) {
      throw new Error("Forbidden: You do not have permission to upload images.");
    }

    const buffer = Buffer.from(data.fileBase64, "base64");
    if (buffer.length > 5 * 1024 * 1024) {
      throw new Error("File size exceeds 5MB limit.");
    }

    const ext = data.fileName.split(".").pop()?.toLowerCase() || "jpg";
    const cleanExt = ["jpg", "jpeg", "png", "webp"].includes(ext) ? ext : "jpg";
    const randomKey = `${Date.now()}-${Math.random().toString(36).substring(2, 9)}.${cleanExt}`;

    const { error: uploadError } = await supabaseAdmin.storage
      .from("product-images")
      .upload(randomKey, buffer, {
        contentType: data.contentType,
        upsert: false,
      });

    if (uploadError) {
      console.error("[Storage Upload Error]", uploadError);
      throw new Error("Failed to upload image to storage");
    }

    const { data: publicUrlData } = supabaseAdmin.storage
      .from("product-images")
      .getPublicUrl(randomKey);

    return {
      url: publicUrlData.publicUrl,
      fileName: randomKey,
    };
  });

export const updateStaffCategory = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        categoryId: z.string().uuid(),
        name_en: z.string().min(2),
        name_ar: z.string().min(2),
        sort_order: z.number().int().default(0),
        image_url: z.string().optional().nullable(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: roleRows } = await supabaseAdmin
      .from("user_roles" as any)
      .select("role")
      .eq("user_id", data.userId);

    const roles = (roleRows || []).map((r: any) => r.role as string);
    if (!roles.some((r) => ["owner", "admin", "manager"].includes(r))) {
      throw new Error("Forbidden: You do not have permission to edit categories.");
    }

    const { error } = await supabaseAdmin
      .from("categories")
      .update({
        name_en: data.name_en,
        name_ar: data.name_ar,
        sort_order: data.sort_order,
        image_url: data.image_url || null,
      })
      .eq("id", data.categoryId);

    if (error) {
      console.error("[Category Update Error]", error);
      throw new Error("Failed to update category");
    }

    await supabaseAdmin.from("audit_logs" as any).insert({
      user_id: data.userId,
      action: "update_category",
      entity_type: "category",
      entity_id: data.categoryId,
      after_state: { name_en: data.name_en, name_ar: data.name_ar },
      created_at: new Date().toISOString(),
    });

    return { success: true };
  });

export const deleteStaffCategory = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        categoryId: z.string().uuid(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const { data: roleRows } = await supabaseAdmin
      .from("user_roles" as any)
      .select("role")
      .eq("user_id", data.userId);

    const roles = (roleRows || []).map((r: any) => r.role as string);
    if (!roles.includes("owner") && !roles.includes("admin")) {
      throw new Error("Forbidden: Only owners and admins can delete categories.");
    }

    const { error } = await supabaseAdmin.from("categories").delete().eq("id", data.categoryId);
    if (error) {
      console.error("[Category Delete Error]", error);
      throw new Error("Failed to delete category");
    }

    await supabaseAdmin.from("audit_logs" as any).insert({
      user_id: data.userId,
      action: "delete_category",
      entity_type: "category",
      entity_id: data.categoryId,
      created_at: new Date().toISOString(),
    });

    return { success: true };
  });

export const reorderStaffCategories = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        userId: z.string().uuid(),
        categoryOrders: z.array(
          z.object({
            id: z.string().uuid(),
            sort_order: z.number().int(),
          }),
        ),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    for (const item of data.categoryOrders) {
      await supabaseAdmin
        .from("categories")
        .update({ sort_order: item.sort_order })
        .eq("id", item.id);
    }

    return { success: true };
  });
