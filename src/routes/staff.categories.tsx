import { createFileRoute } from "@tanstack/react-router";
import { ArrowDown, ArrowUp, Edit2, FolderTree, Plus, Trash2, X } from "lucide-react";
import React, { useEffect, useState } from "react";
import { toast } from "sonner";

import { useI18n } from "@/i18n";
import { useStaffAuth } from "@/lib/staff-auth";
import {
  createStaffCategory,
  deleteStaffCategory,
  getStaffCategories,
  reorderStaffCategories,
  updateStaffCategory,
} from "@/lib/staff-products.functions";

export const Route = createFileRoute("/staff/categories")({
  head: () => ({
    meta: [
      { title: "Categories — Staff Portal" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: StaffCategoriesPage,
});

function StaffCategoriesPage() {
  const { lang } = useI18n();
  const { staffUser } = useStaffAuth();
  const p = staffUser?.permissions;

  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any | null>(null);
  const [nameEn, setNameEn] = useState("");
  const [nameAr, setNameAr] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [saving, setSaving] = useState(false);

  const fetchCats = async () => {
    setLoading(true);
    try {
      const data = await getStaffCategories();
      setCategories(data || []);
    } catch (err: any) {
      toast.error(err.message || "Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCats();
  }, []);

  const handleOpenAdd = () => {
    setEditingCategory(null);
    setNameEn("");
    setNameAr("");
    setImageUrl("");
    setModalOpen(true);
  };

  const handleOpenEdit = (cat: any) => {
    setEditingCategory(cat);
    setNameEn(cat.name_en);
    setNameAr(cat.name_ar);
    setImageUrl(cat.image_url || "");
    setModalOpen(true);
  };

  const handleSaveCategory = async () => {
    if (!staffUser) return;
    if (!nameEn.trim() || !nameAr.trim()) {
      toast.error("Both English and Arabic category names are required");
      return;
    }

    setSaving(true);
    try {
      if (editingCategory) {
        await updateStaffCategory({
          data: {
            userId: staffUser.id,
            categoryId: editingCategory.id,
            name_en: nameEn.trim(),
            name_ar: nameAr.trim(),
            sort_order: editingCategory.sort_order || 0,
            image_url: imageUrl.trim() || null,
          },
        });
        toast.success(lang === "ar" ? "تم تحديث القسم بنجاح" : "Category updated");
      } else {
        await createStaffCategory({
          data: {
            name_en: nameEn.trim(),
            name_ar: nameAr.trim(),
            branchSlug: "new-damietta",
          },
        });
        toast.success(lang === "ar" ? "تم إضافة القسم الجديد" : "Category created");
      }
      setModalOpen(false);
      fetchCats();
    } catch (err: any) {
      toast.error(err.message || "Failed to save category");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (catId: string, name: string) => {
    if (!staffUser) return;
    const confirmed = window.confirm(
      lang === "ar"
        ? `هل أنت متأكد من حذف قسم "${name}"؟`
        : `Are you sure you want to delete category "${name}"?`,
    );
    if (!confirmed) return;

    try {
      await deleteStaffCategory({
        data: { userId: staffUser.id, categoryId: catId },
      });
      toast.success(lang === "ar" ? "تم حذف القسم" : "Category deleted");
      fetchCats();
    } catch (err: any) {
      toast.error(err.message || "Failed to delete category");
    }
  };

  const handleMove = async (index: number, direction: "up" | "down") => {
    if (!staffUser) return;
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= categories.length) return;

    const reordered = [...categories];
    const temp = reordered[index];
    reordered[index] = reordered[targetIndex];
    reordered[targetIndex] = temp;

    // Assign new sort_orders
    const orders = reordered.map((cat, idx) => ({ id: cat.id, sort_order: idx + 1 }));
    setCategories(reordered);

    try {
      await reorderStaffCategories({
        data: { userId: staffUser.id, categoryOrders: orders },
      });
      toast.success(lang === "ar" ? "تم تحديث الترتيب" : "Sort order updated");
    } catch (err: any) {
      toast.error(err.message || "Failed to update order");
      fetchCats();
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-xl font-black tracking-tight text-foreground sm:text-2xl">
              {lang === "ar" ? "أقسام المنيو (Categories)" : "Menu Categories"}
            </h1>
            <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-black text-accent">
              {categories.length}
            </span>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            {lang === "ar"
              ? "إضافة وتعديل وترتيب الأقسام الرئيسية في قائمة الطعام"
              : "Organize, rename, and arrange menu categories in the storefront"}
          </p>
        </div>

        {p?.canManageProducts && (
          <button
            type="button"
            onClick={handleOpenAdd}
            className="tap flex items-center gap-2 rounded-2xl bg-accent px-4 py-2.5 text-xs font-black text-accent-foreground shadow-lg hover:shadow-accent/25 transition-all"
          >
            <Plus className="size-4" />
            <span>{lang === "ar" ? "إضافة قسم جديد" : "Add Category"}</span>
          </button>
        )}
      </div>

      {/* Categories List Table */}
      {loading ? (
        <div className="flex h-64 items-center justify-center rounded-3xl border border-border/60 glass-card">
          <div className="flex flex-col items-center gap-3">
            <div className="size-8 animate-spin rounded-full border-3 border-accent border-t-transparent" />
            <p className="text-xs font-bold text-muted-foreground">Loading categories…</p>
          </div>
        </div>
      ) : categories.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border/80 p-12 text-center glass-card">
          <FolderTree className="mx-auto size-10 text-muted-foreground/40" />
          <h3 className="mt-4 text-sm font-black text-foreground">
            {lang === "ar" ? "لا توجد أقسام مضافة بعد" : "No categories configured"}
          </h3>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-border/70 glass-card">
          <table className="w-full text-start text-xs">
            <thead className="border-b border-border/60 bg-muted/20 text-muted-foreground">
              <tr>
                <th className="p-4 text-start font-bold">#</th>
                <th className="p-4 text-start font-bold">
                  {lang === "ar" ? "الاسم بالعربية" : "Arabic Name"}
                </th>
                <th className="p-4 text-start font-bold">
                  {lang === "ar" ? "الاسم بالإنجليزية" : "English Name"}
                </th>
                <th className="p-4 text-center font-bold">
                  {lang === "ar" ? "الترتيب" : "Reorder"}
                </th>
                <th className="p-4 text-end font-bold">{lang === "ar" ? "إجراءات" : "Actions"}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {categories.map((cat, idx) => (
                <tr key={cat.id} className="transition-colors hover:bg-accent/5">
                  <td className="p-4 font-mono font-bold text-muted-foreground">{idx + 1}</td>
                  <td className="p-4 font-black text-foreground" dir="rtl">
                    {cat.name_ar}
                  </td>
                  <td className="p-4 font-bold text-foreground">{cat.name_en}</td>
                  <td className="p-4">
                    <div className="flex items-center justify-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => handleMove(idx, "up")}
                        className="tap flex size-7 items-center justify-center rounded-lg border border-border bg-background hover:bg-background/80 disabled:opacity-30"
                        title="Move Up"
                      >
                        <ArrowUp className="size-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === categories.length - 1}
                        onClick={() => handleMove(idx, "down")}
                        className="tap flex size-7 items-center justify-center rounded-lg border border-border bg-background hover:bg-background/80 disabled:opacity-30"
                        title="Move Down"
                      >
                        <ArrowDown className="size-3.5" />
                      </button>
                    </div>
                  </td>
                  <td className="p-4 text-end">
                    <div className="flex items-center justify-end gap-1.5">
                      {p?.canManageProducts && (
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(cat)}
                          className="tap flex size-8 items-center justify-center rounded-xl border border-border bg-background/60 hover:bg-background"
                          title="Edit"
                        >
                          <Edit2 className="size-3.5" />
                        </button>
                      )}
                      {p?.canDeleteProducts && (
                        <button
                          type="button"
                          onClick={() => handleDelete(cat.id, cat.name_en)}
                          className="tap flex size-8 items-center justify-center rounded-xl bg-destructive/10 text-destructive hover:bg-destructive/20"
                          title="Delete"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-3xl border border-border/80 bg-background/95 p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <h3 className="text-sm font-black text-foreground">
                {editingCategory
                  ? lang === "ar"
                    ? "تعديل القسم"
                    : "Edit Category"
                  : lang === "ar"
                    ? "إضافة قسم جديد"
                    : "New Category"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="tap text-muted-foreground hover:text-foreground"
              >
                <X className="size-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">
                  {lang === "ar" ? "الاسم بالإنجليزية (Name EN)" : "English Name"} *
                </label>
                <input
                  type="text"
                  value={nameEn}
                  onChange={(e) => setNameEn(e.target.value)}
                  placeholder="e.g. Biryani Specials"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">
                  {lang === "ar" ? "الاسم بالعربية (Name AR)" : "Arabic Name"} *
                </label>
                <input
                  type="text"
                  dir="rtl"
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  placeholder="مثال: أطباق البرياني الخاصة"
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs font-bold"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-foreground">
                  {lang === "ar"
                    ? "رابط أيقونة أو صورة القسم (اختياري)"
                    : "Image/Icon URL (Optional)"}
                </label>
                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-border bg-background px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border/60">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="tap rounded-xl border border-border px-4 py-2 text-xs font-bold"
              >
                {lang === "ar" ? "إلغاء" : "Cancel"}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleSaveCategory}
                className="tap rounded-xl bg-accent px-5 py-2 text-xs font-black text-accent-foreground shadow-md"
              >
                {saving ? "Saving…" : lang === "ar" ? "حفظ" : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
