import { createFileRoute } from "@tanstack/react-router";
import { motion, AnimatePresence } from "framer-motion";
import {
  AlertTriangle,
  Archive,
  Copy,
  Edit3,
  Grid,
  List,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Utensils,
  X,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";

import { ProductWizard } from "@/components/staff/ProductWizard";
import { useI18n } from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { useStaffAuth } from "@/lib/staff-auth";
import { formatPrice } from "@/lib/format";
import {
  bulkUpdateProducts,
  getStaffCategories,
  getStaffProducts,
  permanentDeleteProduct,
  restoreProduct,
  softDeleteProduct,
  toggleProductAvailability,
} from "@/lib/staff-products.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/staff/products")({
  head: () => ({
    meta: [
      { title: "Products Catalog — Staff Portal" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: StaffProductsPage,
});

function StaffProductsPage() {
  const { lang } = useI18n();
  const { staffUser } = useStaffAuth();
  const p = staffUser?.permissions;

  // View state
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [isTrashView, setIsTrashView] = useState(false);

  // Filter & Search states
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [publishedFilter, setPublishedFilter] = useState<"all" | "published" | "draft">("all");
  const [availabilityFilter, setAvailabilityFilter] = useState<"all" | "available" | "sold_out">(
    "all",
  );
  const [dietaryFilter, setDietaryFilter] = useState("all");

  // Pagination & Data
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [totalCount, setTotalCount] = useState(0);
  const [products, setProducts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Selection for bulk actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkActionLoading, setBulkActionLoading] = useState(false);

  // Wizard state
  const [wizardOpen, setWizardOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [duplicateData, setDuplicateData] = useState<any | null>(null);

  // Confirm delete modal
  const [itemToDelete, setItemToDelete] = useState<{ id: string; name: string } | null>(null);

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // Load Categories
  useEffect(() => {
    getStaffCategories()
      .then((cats) => setCategories(cats || []))
      .catch((err) => console.error("Error loading categories", err));
  }, []);

  // Fetch Products
  const fetchProducts = async () => {
    setLoading(true);
    try {
      const res = await getStaffProducts({
        data: {
          search: debouncedSearch,
          categoryId: selectedCategory,
          published: publishedFilter,
          availability: availabilityFilter,
          dietaryTag: dietaryFilter,
          isTrash: isTrashView,
          page,
          pageSize,
        },
      });
      setProducts(res.products);
      setTotalCount(res.total);
    } catch (err: any) {
      console.error("Error fetching products", err);
      toast.error(err.message || "Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [
    debouncedSearch,
    selectedCategory,
    publishedFilter,
    availabilityFilter,
    dietaryFilter,
    isTrashView,
    page,
  ]);

  // Toggle availability inline
  const handleToggleAvailability = async (productId: string, currentVal: boolean) => {
    let activeUserId = staffUser?.id;
    if (!activeUserId) {
      const { data: suData } = await supabase.auth.getUser();
      activeUserId = suData?.user?.id;
    }

    if (!activeUserId) {
      toast.error(
        lang === "ar"
          ? "يرجى تسجيل الدخول كمسؤول أولاً لتعديل التوفر"
          : "Please log in as staff to toggle availability",
      );
      return;
    }

    const newVal = !currentVal;
    // Optimistic update
    setProducts((prev) =>
      prev.map((item) => (item.id === productId ? { ...item, is_available: newVal } : item)),
    );

    try {
      await toggleProductAvailability({
        data: {
          userId: activeUserId,
          productId,
          isAvailable: newVal,
        },
      });
      toast.success(
        newVal
          ? lang === "ar"
            ? "تم تعيين المنتج كمتاح"
            : "Marked as available"
          : lang === "ar"
            ? "تم تعيين المنتج كـ نفذت الكمية"
            : "Marked as sold out",
      );
    } catch (err: any) {
      // Revert on error
      setProducts((prev) =>
        prev.map((item) => (item.id === productId ? { ...item, is_available: currentVal } : item)),
      );
      toast.error(err.message || "Failed to toggle availability");
    }
  };

  // Archive / Soft delete
  const handleArchive = async (productId: string) => {
    if (!staffUser) return;
    try {
      await softDeleteProduct({
        data: { userId: staffUser.id, productId },
      });
      toast.success(lang === "ar" ? "تم أرشفة المنتج" : "Product archived to trash", {
        action: {
          label: lang === "ar" ? "تراجع" : "Undo",
          onClick: () => handleRestore(productId),
        },
      });
      fetchProducts();
    } catch (err: any) {
      toast.error(err.message || "Failed to archive product");
    }
  };

  // Restore from trash
  const handleRestore = async (productId: string) => {
    if (!staffUser) return;
    try {
      await restoreProduct({
        data: { userId: staffUser.id, productId },
      });
      toast.success(lang === "ar" ? "تم استعادة المنتج" : "Product restored from trash");
      fetchProducts();
    } catch (err: any) {
      toast.error(err.message || "Failed to restore product");
    }
  };

  // Permanent Delete
  const handlePermanentDelete = async () => {
    if (!staffUser || !itemToDelete) return;
    try {
      await permanentDeleteProduct({
        data: { userId: staffUser.id, productId: itemToDelete.id },
      });
      toast.success(lang === "ar" ? "تم حذف المنتج نهائياً" : "Product permanently deleted");
      setItemToDelete(null);
      fetchProducts();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete product");
    }
  };

  // Bulk Actions
  const handleBulkAction = async (
    action: "publish" | "unpublish" | "available" | "sold_out" | "archive" | "restore",
  ) => {
    if (!staffUser || selectedIds.length === 0) return;
    setBulkActionLoading(true);
    try {
      await bulkUpdateProducts({
        data: {
          userId: staffUser.id,
          productIds: selectedIds,
          action,
        },
      });
      toast.success(`Updated ${selectedIds.length} products`);
      setSelectedIds([]);
      fetchProducts();
    } catch (err: any) {
      toast.error(err.message || "Failed to perform bulk update");
    } finally {
      setBulkActionLoading(false);
    }
  };

  // Selection helpers
  const handleSelectAll = () => {
    if (selectedIds.length === products.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(products.map((p) => p.id));
    }
  };

  const handleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  // Open Add Product Wizard
  const handleOpenAdd = () => {
    setEditingProductId(null);
    setDuplicateData(null);
    setWizardOpen(true);
  };

  // Open Edit
  const handleOpenEdit = (id: string) => {
    setEditingProductId(id);
    setDuplicateData(null);
    setWizardOpen(true);
  };

  // Duplicate Product
  const handleDuplicate = (product: any) => {
    setEditingProductId(null);
    setDuplicateData({
      ...product,
      slug: `${product.slug}-copy`,
      name_en: `${product.name_en} (Copy)`,
      name_ar: `${product.name_ar} (نسخة)`,
      sku: product.sku ? `${product.sku}-COPY` : "",
      is_published: false,
    });
    setWizardOpen(true);
  };

  const totalPages = Math.ceil(totalCount / pageSize);

  return (
    <div className="space-y-6">
      {/* Top Bar: Title, Trash toggle, Add Product button */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-black tracking-tight text-foreground sm:text-2xl">
              {isTrashView
                ? lang === "ar"
                  ? "سلة المحذوفات (Trash)"
                  : "Archived Products (Trash)"
                : lang === "ar"
                  ? "قائمة المنتجات (Menu Catalog)"
                  : "Menu Products Catalog"}
            </h1>
            <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-black text-accent">
              {totalCount}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {lang === "ar"
              ? "إدارة الأطباق، الأسعار، القيم الغذائية، والتوافر بالفروع"
              : "Manage dishes, dynamic pricing, nutritional info, and branch availability"}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Trash Toggle */}
          <button
            type="button"
            onClick={() => {
              setIsTrashView(!isTrashView);
              setPage(1);
              setSelectedIds([]);
            }}
            className={cn(
              "tap flex items-center gap-2 rounded-2xl border px-3.5 py-2 text-xs font-bold transition-all",
              isTrashView
                ? "border-rose-500/40 bg-rose-500/10 text-rose-500 shadow-sm"
                : "border-border bg-background/60 text-muted-foreground hover:bg-background hover:text-foreground",
            )}
          >
            <Archive className="size-4" />
            <span>
              {isTrashView
                ? lang === "ar"
                  ? "عرض المنتجات النشطة"
                  : "Active Products"
                : lang === "ar"
                  ? "المحذوفات"
                  : "Trash"}
            </span>
          </button>

          {/* Add Product Button (Manager+) */}
          {p?.canManageProducts && !isTrashView && (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="tap flex items-center gap-2 rounded-2xl bg-accent px-4 py-2.5 text-xs font-black text-accent-foreground shadow-lg hover:shadow-accent/25 transition-all"
            >
              <Plus className="size-4" />
              <span>{lang === "ar" ? "إضافة منتج جديد" : "Add Product"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Filter and Search Controls */}
      <div className="rounded-2xl border border-border/70 glass-card p-4 space-y-3">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="absolute start-3.5 top-2.5 size-4 text-muted-foreground" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === "ar"
                  ? "بحث بالاسم، الرابط، أو الرمز (SKU)…"
                  : "Search by dish name, slug, or SKU…"
              }
              className="w-full rounded-xl border border-border/80 bg-background/60 ps-10 pe-9 py-2 text-xs font-medium outline-hidden focus:border-accent focus:ring-1 focus:ring-accent"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute end-3 top-2.5 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>

          {/* View Mode Switcher */}
          <div className="flex items-center gap-1 rounded-xl border border-border/80 bg-background/60 p-1">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              className={cn(
                "tap flex size-8 items-center justify-center rounded-lg transition-colors",
                viewMode === "table"
                  ? "bg-accent text-accent-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
              title="Table View"
            >
              <List className="size-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("grid")}
              className={cn(
                "tap flex size-8 items-center justify-center rounded-lg transition-colors",
                viewMode === "grid"
                  ? "bg-accent text-accent-foreground shadow-xs"
                  : "text-muted-foreground hover:text-foreground",
              )}
              title="Grid View"
            >
              <Grid className="size-4" />
            </button>
          </div>
        </div>

        {/* Dropdown Filters */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 text-xs font-medium">
          {/* Category Filter */}
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-border/80 bg-background/60 px-3 py-2 text-xs"
          >
            <option value="all">{lang === "ar" ? "جميع الأقسام" : "All Categories"}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {lang === "ar" ? c.name_ar : c.name_en}
              </option>
            ))}
          </select>

          {/* Published Filter */}
          <select
            value={publishedFilter}
            onChange={(e) => {
              setPublishedFilter(e.target.value as any);
              setPage(1);
            }}
            className="rounded-xl border border-border/80 bg-background/60 px-3 py-2 text-xs"
          >
            <option value="all">{lang === "ar" ? "حالة النشر: الكل" : "Publish: All"}</option>
            <option value="published">{lang === "ar" ? "منشور (Published)" : "Published"}</option>
            <option value="draft">{lang === "ar" ? "مسودة (Draft)" : "Draft"}</option>
          </select>

          {/* Availability Filter */}
          <select
            value={availabilityFilter}
            onChange={(e) => {
              setAvailabilityFilter(e.target.value as any);
              setPage(1);
            }}
            className="rounded-xl border border-border/80 bg-background/60 px-3 py-2 text-xs"
          >
            <option value="all">{lang === "ar" ? "التوفر: الكل" : "Availability: All"}</option>
            <option value="available">{lang === "ar" ? "متاح للطلب" : "Available"}</option>
            <option value="sold_out">{lang === "ar" ? "نفذت الكمية" : "Sold Out"}</option>
          </select>

          {/* Dietary Filter */}
          <select
            value={dietaryFilter}
            onChange={(e) => {
              setDietaryFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-border/80 bg-background/60 px-3 py-2 text-xs"
          >
            <option value="all">{lang === "ar" ? "التصنيف الغذائي: الكل" : "Dietary: All"}</option>
            <option value="vegetarian">
              {lang === "ar" ? "نباتي (Vegetarian)" : "Vegetarian"}
            </option>
            <option value="vegan">{lang === "ar" ? "نباتي صرف (Vegan)" : "Vegan"}</option>
            <option value="gluten_free">
              {lang === "ar" ? "خالي من الجلوتين" : "Gluten-Free"}
            </option>
            <option value="halal">{lang === "ar" ? "حلال (Halal)" : "Halal"}</option>
            <option value="keto">{lang === "ar" ? "كيتو (Keto)" : "Keto"}</option>
          </select>
        </div>
      </div>

      {/* Bulk Actions Floating Bar */}
      <AnimatePresence>
        {selectedIds.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 15 }}
            className="sticky bottom-6 z-30 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-accent/40 bg-accent/10 p-4 backdrop-blur-xl shadow-xl"
          >
            <div className="flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded-full bg-accent text-[11px] font-black text-accent-foreground">
                {selectedIds.length}
              </span>
              <span className="text-xs font-black text-foreground">
                {lang === "ar" ? "منتج محدد" : "selected products"}
              </span>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="text-[11px] font-bold text-muted-foreground hover:text-foreground underline ms-2"
              >
                {lang === "ar" ? "إلغاء التحديد" : "Deselect all"}
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!isTrashView ? (
                <>
                  <button
                    type="button"
                    disabled={bulkActionLoading}
                    onClick={() => handleBulkAction("available")}
                    className="tap rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold text-emerald-500 hover:bg-background/80"
                  >
                    {lang === "ar" ? "تعيين كمتاح" : "Mark Available"}
                  </button>
                  <button
                    type="button"
                    disabled={bulkActionLoading}
                    onClick={() => handleBulkAction("sold_out")}
                    className="tap rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold text-amber-500 hover:bg-background/80"
                  >
                    {lang === "ar" ? "تعيين كـ نفذت الكمية" : "Mark Sold Out"}
                  </button>
                  <button
                    type="button"
                    disabled={bulkActionLoading}
                    onClick={() => handleBulkAction("publish")}
                    className="tap rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold hover:bg-background/80"
                  >
                    {lang === "ar" ? "نشر" : "Publish"}
                  </button>
                  <button
                    type="button"
                    disabled={bulkActionLoading}
                    onClick={() => handleBulkAction("unpublish")}
                    className="tap rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold hover:bg-background/80"
                  >
                    {lang === "ar" ? "إلغاء النشر (مسودة)" : "Draft"}
                  </button>
                  {p?.canDeleteProducts && (
                    <button
                      type="button"
                      disabled={bulkActionLoading}
                      onClick={() => handleBulkAction("archive")}
                      className="tap rounded-xl bg-destructive/15 px-3 py-1.5 text-xs font-bold text-destructive hover:bg-destructive/25"
                    >
                      {lang === "ar" ? "أرشفة للسلة" : "Archive"}
                    </button>
                  )}
                </>
              ) : (
                p?.canDeleteProducts && (
                  <button
                    type="button"
                    disabled={bulkActionLoading}
                    onClick={() => handleBulkAction("restore")}
                    className="tap rounded-xl bg-accent px-4 py-1.5 text-xs font-black text-accent-foreground"
                  >
                    {lang === "ar" ? "استعادة المحددة" : "Restore Selected"}
                  </button>
                )
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content: Table or Grid */}
      {loading ? (
        <div className="flex h-64 items-center justify-center rounded-2xl border border-border/60 glass-card">
          <div className="flex flex-col items-center gap-3">
            <div className="size-8 animate-spin rounded-full border-3 border-accent border-t-transparent" />
            <p className="text-xs font-bold text-muted-foreground">Loading products…</p>
          </div>
        </div>
      ) : products.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-border/80 p-12 text-center glass-card">
          <div className="flex size-14 items-center justify-center rounded-2xl bg-accent/15 text-accent">
            <Utensils className="size-7" />
          </div>
          <h3 className="mt-4 text-base font-black text-foreground">
            {lang === "ar" ? "لا توجد منتجات مطابقة" : "No products found"}
          </h3>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            {isTrashView
              ? lang === "ar"
                ? "سلة المحذوفات فارغة حالياً."
                : "The trash bin is currently empty."
              : lang === "ar"
                ? "جرّب تغيير فلاتر البحث أو أضف منتجاً جديداً إلى القائمة."
                : "Try adjusting your search filters or add a new dish to the catalog."}
          </p>
          {p?.canManageProducts && !isTrashView && (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="tap mt-4 inline-flex items-center gap-2 rounded-2xl bg-accent px-4 py-2.5 text-xs font-black text-accent-foreground shadow-md"
            >
              <Plus className="size-4" />
              <span>{lang === "ar" ? "إضافة الطبق الأول" : "Add First Product"}</span>
            </button>
          )}
        </div>
      ) : viewMode === "table" ? (
        /* TABLE VIEW */
        <div className="space-y-3">
          {/* Mobile card view — the desktop table is unusable below md */}
          <div className="space-y-2.5 md:hidden">
            {products.map((item) => {
              const isSelected = selectedIds.includes(item.id);
              const primaryImg = item.product_images?.[0]?.url;
              const catName = lang === "ar" ? item.categories?.name_ar : item.categories?.name_en;
              return (
                <div
                  key={item.id}
                  className={cn(
                    "glass-card flex items-center gap-3 rounded-2xl border border-border/70 p-3",
                    isSelected && "ring-2 ring-accent",
                  )}
                >
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={() => handleSelectOne(item.id)}
                    aria-label={lang === "ar" ? "تحديد المنتج" : "Select product"}
                    className="size-5 shrink-0 rounded-md border-border"
                  />

                  <div className="relative size-14 shrink-0 overflow-hidden rounded-xl border border-border bg-black/10">
                    {primaryImg ? (
                      <img
                        src={primaryImg}
                        alt={item.name_en}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-muted-foreground/40">
                        <Utensils className="size-5" />
                      </div>
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-black text-foreground">
                      {lang === "ar" ? item.name_ar : item.name_en}
                    </p>
                    {catName ? (
                      <p className="truncate text-[11px] text-muted-foreground">{catName}</p>
                    ) : null}
                    <div className="mt-1 flex flex-wrap items-center gap-2">
                      <span className="num text-xs font-black text-accent">
                        {formatPrice(item.base_price, lang)}
                      </span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[9px] font-black",
                          item.is_published
                            ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                            : "bg-muted text-muted-foreground",
                        )}
                      >
                        {item.is_published
                          ? lang === "ar"
                            ? "منشور"
                            : "Published"
                          : lang === "ar"
                            ? "مسودة"
                            : "Draft"}
                      </span>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-col items-end gap-2">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={item.is_available}
                      aria-label={lang === "ar" ? "حالة التوفر" : "Availability"}
                      onClick={() => handleToggleAvailability(item.id, item.is_available)}
                      className={cn(
                        "tap relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out",
                        item.is_available ? "bg-emerald-500" : "bg-neutral-600",
                      )}
                    >
                      <span
                        className={cn(
                          "pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
                          item.is_available
                            ? "ltr:translate-x-5 rtl:-translate-x-5"
                            : "translate-x-0",
                        )}
                      />
                    </button>

                    <div className="flex items-center gap-1.5">
                      {!isTrashView ? (
                        <>
                          {p?.canManageProducts && (
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(item.id)}
                              aria-label={lang === "ar" ? "تعديل" : "Edit"}
                              className="tap flex size-8 items-center justify-center rounded-lg border border-border bg-background/60"
                            >
                              <Edit3 className="size-3.5" />
                            </button>
                          )}
                          {p?.canDeleteProducts && (
                            <button
                              type="button"
                              onClick={() => handleArchive(item.id)}
                              aria-label={lang === "ar" ? "أرشفة" : "Archive"}
                              className="tap flex size-8 items-center justify-center rounded-lg bg-destructive/10 text-destructive"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </>
                      ) : (
                        <>
                          {p?.canDeleteProducts && (
                            <button
                              type="button"
                              onClick={() => handleRestore(item.id)}
                              aria-label={lang === "ar" ? "استعادة" : "Restore"}
                              className="tap flex size-8 items-center justify-center rounded-lg bg-accent text-accent-foreground"
                            >
                              <RotateCcw className="size-3.5" />
                            </button>
                          )}
                          {p?.canDeleteProducts && (
                            <button
                              type="button"
                              onClick={() => setItemToDelete({ id: item.id, name: item.name_en })}
                              aria-label={lang === "ar" ? "حذف نهائي" : "Delete permanently"}
                              className="tap flex size-8 items-center justify-center rounded-lg bg-destructive/15 text-destructive"
                            >
                              <Trash2 className="size-3.5" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Desktop table */}
          <div className="hidden overflow-hidden rounded-3xl border border-border/70 glass-card md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-start text-xs">
                <thead className="border-b border-border/60 bg-muted/20 text-muted-foreground">
                  <tr>
                    <th className="p-4 text-start">
                      <input
                        type="checkbox"
                        checked={products.length > 0 && selectedIds.length === products.length}
                        onChange={handleSelectAll}
                        className="size-4 rounded-md border-border"
                      />
                    </th>
                    <th className="p-4 text-start font-bold">
                      {lang === "ar" ? "المنتج" : "Product"}
                    </th>
                    <th className="p-4 text-start font-bold">
                      {lang === "ar" ? "القسم" : "Category"}
                    </th>
                    <th className="p-4 text-start font-bold">
                      {lang === "ar" ? "السعر" : "Price"}
                    </th>
                    <th className="p-4 text-start font-bold">
                      {lang === "ar" ? "القيم والحرارة" : "Calories & Spice"}
                    </th>
                    <th className="p-4 text-start font-bold">
                      {lang === "ar" ? "النشر" : "Status"}
                    </th>
                    <th className="p-4 text-start font-bold">
                      {lang === "ar" ? "التوفر" : "Available"}
                    </th>
                    <th className="p-4 text-end font-bold">
                      {lang === "ar" ? "إجراءات" : "Actions"}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {products.map((item) => {
                    const isSelected = selectedIds.includes(item.id);
                    const primaryImg = item.product_images?.[0]?.url;
                    const catName =
                      lang === "ar" ? item.categories?.name_ar : item.categories?.name_en;

                    return (
                      <tr
                        key={item.id}
                        className={cn(
                          "transition-colors hover:bg-accent/5",
                          isSelected && "bg-accent/10",
                        )}
                      >
                        {/* Checkbox */}
                        <td className="p-4">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleSelectOne(item.id)}
                            className="size-4 rounded-md border-border"
                          />
                        </td>

                        {/* Product Thumbnail & Names */}
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="relative size-12 shrink-0 overflow-hidden rounded-xl border border-border bg-black/10">
                              {primaryImg ? (
                                <img
                                  src={primaryImg}
                                  alt={item.name_en}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-muted-foreground/40">
                                  <Utensils className="size-5" />
                                </div>
                              )}
                              {!primaryImg && (
                                <span
                                  title="Missing image"
                                  className="absolute bottom-0.5 end-0.5 size-2 rounded-full bg-amber-500"
                                />
                              )}
                            </div>
                            <div>
                              <p className="font-black text-foreground">
                                {lang === "ar" ? item.name_ar : item.name_en}
                              </p>
                              <p className="text-[11px] text-muted-foreground">
                                {lang === "ar" ? item.name_en : item.name_ar}
                              </p>
                              <span className="font-mono text-[10px] text-muted-foreground">
                                {item.slug}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Category */}
                        <td className="p-4">
                          <span className="rounded-lg border border-border bg-background/50 px-2 py-1 text-[11px] font-bold">
                            {catName || "Uncategorized"}
                          </span>
                        </td>

                        {/* Price */}
                        <td className="p-4">
                          <div>
                            <span className="font-black text-accent">{item.base_price} EGP</span>
                            {item.compare_at_price && item.compare_at_price > item.base_price && (
                              <span className="ms-1.5 text-[10px] text-muted-foreground line-through">
                                {item.compare_at_price}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Nutrition & Spice */}
                        <td className="p-4">
                          <div className="flex items-center gap-2">
                            {item.kcal ? (
                              <span className="rounded-md bg-muted/40 px-1.5 py-0.5 text-[10px] font-bold">
                                {item.kcal} kcal
                              </span>
                            ) : null}
                            {item.spice_level > 0 ? (
                              <span
                                className="text-rose-500 text-xs"
                                title={`Spice level: ${item.spice_level}`}
                              >
                                {"🌶️".repeat(item.spice_level)}
                              </span>
                            ) : null}
                          </div>
                        </td>

                        {/* Published Status */}
                        <td className="p-4">
                          {item.is_published ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[10px] font-black text-emerald-500">
                              <span className="size-1.5 rounded-full bg-emerald-500" />
                              {lang === "ar" ? "منشور" : "Published"}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-[10px] font-bold text-muted-foreground">
                              {lang === "ar" ? "مسودة" : "Draft"}
                            </span>
                          )}
                        </td>

                        {/* Availability Switch (any staff user) */}
                        <td className="p-4">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={item.is_available}
                            aria-label={lang === "ar" ? "حالة التوفر" : "Availability"}
                            onClick={() => handleToggleAvailability(item.id, item.is_available)}
                            title={
                              item.is_available
                                ? lang === "ar"
                                  ? "متاح (اضغط لتغيير الحالة إلى غير متاح)"
                                  : "Available (Click to mark sold out)"
                                : lang === "ar"
                                  ? "نفذت الكمية (اضغط للتعيين كمتاح)"
                                  : "Sold Out (Click to mark available)"
                            }
                            className={cn(
                              "tap relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                              item.is_available
                                ? "bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.45)]"
                                : "bg-neutral-600 hover:bg-neutral-500",
                            )}
                          >
                            <span
                              className={cn(
                                "pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
                                item.is_available
                                  ? "translate-x-5 rtl:-translate-x-5"
                                  : "translate-x-0 rtl:translate-x-0",
                              )}
                            />
                          </button>
                        </td>

                        {/* Actions */}
                        <td className="p-4 text-end">
                          <div className="flex items-center justify-end gap-1.5">
                            {!isTrashView ? (
                              <>
                                {p?.canManageProducts && (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenEdit(item.id)}
                                    className="tap flex size-8 items-center justify-center rounded-xl border border-border bg-background/60 hover:bg-background text-foreground"
                                    title="Edit"
                                  >
                                    <Edit3 className="size-3.5" />
                                  </button>
                                )}

                                {p?.canManageProducts && (
                                  <button
                                    type="button"
                                    onClick={() => handleDuplicate(item)}
                                    className="tap flex size-8 items-center justify-center rounded-xl border border-border bg-background/60 hover:bg-background text-muted-foreground hover:text-foreground"
                                    title="Duplicate"
                                  >
                                    <Copy className="size-3.5" />
                                  </button>
                                )}

                                {p?.canDeleteProducts && (
                                  <button
                                    type="button"
                                    onClick={() => handleArchive(item.id)}
                                    className="tap flex size-8 items-center justify-center rounded-xl bg-destructive/10 text-destructive hover:bg-destructive/20"
                                    title="Archive to trash"
                                  >
                                    <Trash2 className="size-3.5" />
                                  </button>
                                )}
                              </>
                            ) : (
                              <>
                                {p?.canDeleteProducts && (
                                  <button
                                    type="button"
                                    onClick={() => handleRestore(item.id)}
                                    className="tap flex items-center gap-1 rounded-xl bg-accent px-2.5 py-1 text-[11px] font-black text-accent-foreground"
                                  >
                                    <RotateCcw className="size-3" />
                                    <span>{lang === "ar" ? "استعادة" : "Restore"}</span>
                                  </button>
                                )}

                                {p?.canDeleteProducts && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setItemToDelete({ id: item.id, name: item.name_en })
                                    }
                                    className="tap flex size-8 items-center justify-center rounded-xl bg-destructive/15 text-destructive hover:bg-destructive/25"
                                    title="Permanently delete"
                                  >
                                    <Trash2 className="size-3.5" />
                                  </button>
                                )}
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* GRID VIEW */
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {products.map((item) => {
            const primaryImg = item.product_images?.[0]?.url;
            const isSelected = selectedIds.includes(item.id);

            return (
              <div
                key={item.id}
                className={cn(
                  "group relative flex flex-col overflow-hidden rounded-3xl border border-border/80 glass-card transition-all",
                  isSelected && "ring-2 ring-accent",
                )}
              >
                {/* Image */}
                <div className="relative aspect-[4/3] w-full bg-black/10">
                  {primaryImg ? (
                    <img
                      src={primaryImg}
                      alt={item.name_en}
                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center text-muted-foreground/40">
                      <Utensils className="size-10" />
                    </div>
                  )}

                  {/* Select Checkbox */}
                  <div className="absolute top-2.5 start-2.5">
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => handleSelectOne(item.id)}
                      className="size-4.5 rounded-md border-border bg-background/80"
                    />
                  </div>

                  {/* Availability badge */}
                  <div className="absolute top-2.5 end-2.5">
                    <span
                      className={cn(
                        "rounded-full px-2 py-0.5 text-[10px] font-black shadow-md",
                        item.is_available
                          ? "bg-emerald-500 text-white"
                          : "bg-neutral-800 text-neutral-300",
                      )}
                    >
                      {item.is_available ? "Available" : "Sold Out"}
                    </span>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <h4 className="text-sm font-black text-foreground line-clamp-1">
                      {lang === "ar" ? item.name_ar : item.name_en}
                    </h4>
                    <p className="text-xs text-muted-foreground line-clamp-1">
                      {lang === "ar" ? item.name_en : item.name_ar}
                    </p>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="text-sm font-black text-accent">{item.base_price} EGP</span>
                    <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                      {item.kcal && <span>{item.kcal} kcal</span>}
                      {item.spice_level > 0 && <span>{"🌶️".repeat(item.spice_level)}</span>}
                    </div>
                  </div>

                  {/* Inline Availability Switch & Actions */}
                  <div className="flex items-center justify-between border-t border-border/50 pt-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={item.is_available}
                        aria-label={lang === "ar" ? "حالة التوفر" : "Availability"}
                        onClick={() => handleToggleAvailability(item.id, item.is_available)}
                        className={cn(
                          "tap relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-hidden",
                          item.is_available
                            ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.35)]"
                            : "bg-neutral-600 hover:bg-neutral-500",
                        )}
                        title={
                          item.is_available
                            ? "Available (Click to toggle)"
                            : "Sold Out (Click to toggle)"
                        }
                      >
                        <span
                          className={cn(
                            "pointer-events-none inline-block size-5 transform rounded-full bg-white shadow-md ring-0 transition duration-200 ease-in-out",
                            item.is_available
                              ? "translate-x-5 rtl:-translate-x-5"
                              : "translate-x-0 rtl:translate-x-0",
                          )}
                        />
                      </button>
                      <span
                        className={cn(
                          "text-[11px] font-black uppercase tracking-wider",
                          item.is_available ? "text-emerald-500" : "text-muted-foreground",
                        )}
                      >
                        {item.is_available
                          ? lang === "ar"
                            ? "متاح"
                            : "Active"
                          : lang === "ar"
                            ? "نفذت الكمية"
                            : "Sold Out"}
                      </span>
                    </div>

                    <div className="flex items-center gap-1">
                      {p?.canManageProducts && (
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(item.id)}
                          className="tap flex size-7 items-center justify-center rounded-lg border border-border bg-background"
                          title="Edit"
                        >
                          <Edit3 className="size-3.5" />
                        </button>
                      )}
                      {p?.canDeleteProducts && (
                        <button
                          type="button"
                          onClick={() => handleArchive(item.id)}
                          className="tap flex size-7 items-center justify-center rounded-lg bg-destructive/10 text-destructive"
                          title="Archive"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between rounded-2xl border border-border/60 glass-card px-4 py-3">
          <p className="text-xs text-muted-foreground">
            {lang === "ar" ? `صفحة ${page} من ${totalPages}` : `Page ${page} of ${totalPages}`}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="tap rounded-xl border border-border bg-background px-3 py-1 text-xs font-bold disabled:opacity-40"
            >
              {lang === "ar" ? "السابق" : "Previous"}
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="tap rounded-xl border border-border bg-background px-3 py-1 text-xs font-bold disabled:opacity-40"
            >
              {lang === "ar" ? "التالي" : "Next"}
            </button>
          </div>
        </div>
      )}

      {/* Product Wizard Modal */}
      {wizardOpen && (
        <ProductWizard
          productId={editingProductId}
          initialData={duplicateData}
          onClose={() => setWizardOpen(false)}
          onSaved={() => {
            fetchProducts();
            setWizardOpen(false);
          }}
        />
      )}

      {/* Permanent Delete Confirmation Modal */}
      {itemToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-destructive/30 bg-background/95 p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-destructive">
              <AlertTriangle className="size-6" />
              <h3 className="text-base font-black">
                {lang === "ar" ? "حذف نهائي لا يمكن التراجع عنه" : "Permanent Deletion Warning"}
              </h3>
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              {lang === "ar"
                ? `هل أنت متأكد من حذف المنتج "${itemToDelete.name}" نهائياً من قاعدة البيانات؟ سيتم مسح جميع الصور وسجلات التوافر المرتبطة به.`
                : `Are you sure you want to permanently delete "${itemToDelete.name}" from the database? All associated images and availability records will be deleted forever.`}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setItemToDelete(null)}
                className="tap rounded-xl border border-border px-4 py-2 text-xs font-bold"
              >
                {lang === "ar" ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handlePermanentDelete}
                className="tap rounded-xl bg-destructive px-4 py-2 text-xs font-black text-destructive-foreground shadow-md"
              >
                {lang === "ar" ? "نعم، احذف نهائياً" : "Yes, Delete Forever"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
