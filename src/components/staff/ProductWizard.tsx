import { motion, AnimatePresence } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  DollarSign,
  Eye,
  Flame,
  Globe,
  Heart,
  Layers,
  Minus,
  Moon,
  Plus,
  Save,
  SlidersHorizontal,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Upload,
  Utensils,
  X,
} from "lucide-react";
import React, { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { useI18n } from "@/i18n";
import { useStaffAuth } from "@/lib/staff-auth";
import {
  createStaffCategory,
  getStaffCategories,
  getStaffProductDetails,
  saveStaffProduct,
  uploadStaffProductImage,
} from "@/lib/staff-products.functions";
import { cn } from "@/lib/utils";

const ALLERGEN_OPTIONS = [
  { id: "dairy", label_en: "Dairy", label_ar: "منتجات ألبان" },
  { id: "gluten", label_en: "Gluten / Wheat", label_ar: "جلوتين / قمح" },
  { id: "nuts", label_en: "Tree Nuts", label_ar: "مكسرات" },
  { id: "peanuts", label_en: "Peanuts", label_ar: "فول سوداني" },
  { id: "eggs", label_en: "Eggs", label_ar: "بيض" },
  { id: "soy", label_en: "Soy", label_ar: "صويا" },
  { id: "shellfish", label_en: "Shellfish", label_ar: "مأكولات بحرية / قشريات" },
  { id: "fish", label_en: "Fish", label_ar: "أسماك" },
  { id: "sesame", label_en: "Sesame", label_ar: "سمسم" },
  { id: "mustard", label_en: "Mustard", label_ar: "خردل" },
];

const DIETARY_OPTIONS = [
  { id: "halal", label_en: "Halal", label_ar: "حلال" },
  { id: "vegetarian", label_en: "Vegetarian", label_ar: "نباتي" },
  { id: "vegan", label_en: "Vegan", label_ar: "نباتي صرف" },
  { id: "gluten_free", label_en: "Gluten-Free", label_ar: "خالي من الجلوتين" },
  { id: "keto", label_en: "Keto Friendly", label_ar: "مناسب للكيتو" },
  { id: "low_carb", label_en: "Low Carb", label_ar: "قليل الكربوهيدرات" },
  { id: "dairy_free", label_en: "Dairy-Free", label_ar: "خالي من الألبان" },
];

const BADGE_PRESETS = [
  { id: "bestseller", label_en: "Best Seller", label_ar: "الأكثر طلباً" },
  { id: "new", label_en: "New Arrival", label_ar: "جديد" },
  { id: "chefs_special", label_en: "Chef's Special", label_ar: "اختيار الشيف" },
  { id: "must_try", label_en: "Must Try", label_ar: "يستحق التجربة" },
  { id: "limited", label_en: "Limited Offer", label_ar: "لفترة محدودة" },
];

const STEPS = [
  { id: 1, label_en: "Basics", label_ar: "البيانات الأساسية" },
  { id: 2, label_en: "Description", label_ar: "الوصف التفصيلي" },
  { id: 3, label_en: "Images", label_ar: "الصور والوسائط" },
  { id: 4, label_en: "Pricing", label_ar: "التسعير والتكلفة" },
  { id: 5, label_en: "Nutrition", label_ar: "القيم الغذائية والحساسية" },
  { id: 6, label_en: "Options", label_ar: "الخيارات والإضافات" },
  { id: 7, label_en: "Availability", label_ar: "التوفر والفروع" },
  { id: 8, label_en: "Rating", label_ar: "التقييمات" },
  { id: 9, label_en: "Review", label_ar: "المعاينة والنشر" },
];

export interface ProductWizardProps {
  productId?: string | null;
  initialData?: any;
  onClose: () => void;
  onSaved: () => void;
}

export function ProductWizard({ productId, initialData, onClose, onSaved }: ProductWizardProps) {
  const { lang, dir } = useI18n();
  const { staffUser } = useStaffAuth();
  const canSeeCostPrice = staffUser?.role === "owner" || staffUser?.role === "admin";

  const [currentStep, setCurrentStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  // Categories state
  const [categories, setCategories] = useState<
    Array<{ id: string; name_en: string; name_ar: string }>
  >([]);
  const [newCatNameEn, setNewCatNameEn] = useState("");
  const [newCatNameAr, setNewCatNameAr] = useState("");
  const [showNewCatInput, setShowNewCatInput] = useState(false);
  const [creatingCat, setCreatingCat] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    id: productId || undefined,
    slug: "",
    sku: "",
    name_en: "",
    name_ar: "",
    description_en: "",
    description_ar: "",
    category_id: "",
    base_price: 100,
    compare_at_price: null as number | null,
    cost_price: null as number | null,
    kcal: null as number | null,
    protein_g: null as number | null,
    carbs_g: null as number | null,
    fat_g: null as number | null,
    serving_size: "",
    allergens: [] as string[],
    dietary_tags: [] as string[],
    spice_level: 0,
    prep_time_min: 15,
    badges: [] as string[],
    is_available: true,
    is_published: true,
    initial_rating: null as number | null,
    initial_rating_count: 0,
    images: [] as Array<{
      url: string;
      alt_en: string;
      alt_ar: string;
      is_primary: boolean;
      sort_order: number;
    }>,
    option_groups: [] as Array<{
      id?: string;
      name_en: string;
      name_ar: string;
      type: "single" | "multiple";
      is_required: boolean;
      min_select: number;
      max_select: number;
      options: Array<{
        name_en: string;
        name_ar: string;
        price_delta: number;
        is_default: boolean;
      }>;
    }>,
  });

  // Preview interactive state
  const [previewLang, setPreviewLang] = useState<"en" | "ar">("ar");
  const [previewTheme, setPreviewTheme] = useState<"dark" | "light">("dark");
  const [previewFavorite, setPreviewFavorite] = useState(false);
  const [previewCartQty, setPreviewCartQty] = useState(0);
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);

  // Load Categories
  useEffect(() => {
    getStaffCategories()
      .then((cats) => {
        setCategories(cats || []);
        if (cats && cats.length > 0 && cats[0] && !formData.category_id) {
          setFormData((prev) => ({ ...prev, category_id: cats[0]!.id }));
        }
      })
      .catch((err) => console.error("Error loading categories", err));
  }, []);

  // Hydrate Product Data if editing or duplicating
  useEffect(() => {
    if (productId) {
      setLoading(true);
      getStaffProductDetails({ data: { productId } })
        .then((res) => {
          const p = res.product as any;
          const ogs = res.optionGroups as any[];

          const mappedImages = (p.product_images || []).map((img: any) => ({
            url: img.url,
            alt_en: img.alt_en || p.name_en,
            alt_ar: img.alt_ar || p.name_ar,
            is_primary: Boolean(img.is_primary),
            sort_order: img.sort_order || 0,
          }));

          const mappedGroups = (ogs || []).map((og: any) => ({
            id: og.id,
            name_en: og.name_en,
            name_ar: og.name_ar,
            type: og.type || (og.max_select > 1 ? "multiple" : "single"),
            is_required: Boolean(og.is_required),
            min_select: og.min_select || 0,
            max_select: og.max_select || 1,
            options: (og.options || []).map((opt: any) => ({
              name_en: opt.name_en,
              name_ar: opt.name_ar,
              price_delta: opt.price_delta || 0,
              is_default: Boolean(opt.is_default),
            })),
          }));

          setFormData({
            id: p.id,
            slug: p.slug,
            sku: p.sku || "",
            name_en: p.name_en,
            name_ar: p.name_ar,
            description_en: p.description_en || "",
            description_ar: p.description_ar || "",
            category_id: p.category_id || "",
            base_price: p.base_price,
            compare_at_price: p.compare_at_price || null,
            cost_price: p.cost_price || null,
            kcal: p.kcal || null,
            protein_g: p.protein_g ? Number(p.protein_g) : null,
            carbs_g: p.carbs_g ? Number(p.carbs_g) : null,
            fat_g: p.fat_g ? Number(p.fat_g) : null,
            serving_size: p.serving_size || "",
            allergens: p.allergens || [],
            dietary_tags: p.dietary_tags || [],
            spice_level: p.spice_level ?? 0,
            prep_time_min: p.prep_time_min || 15,
            badges: p.badges || [],
            is_available: p.is_available ?? true,
            is_published: p.is_published ?? true,
            initial_rating: p.initial_rating ? Number(p.initial_rating) : null,
            initial_rating_count: p.initial_rating_count || 0,
            images: mappedImages,
            option_groups: mappedGroups,
          });
        })
        .catch((err) => {
          console.error("Failed to load product details", err);
          toast.error("Could not load product details");
        })
        .finally(() => setLoading(false));
    } else if (initialData) {
      // Duplicate mode
      setFormData((prev) => ({
        ...prev,
        ...initialData,
        id: undefined,
        slug: `${initialData.slug}-copy`,
        sku: initialData.sku ? `${initialData.sku}-COPY` : "",
        is_published: false,
      }));
    } else {
      // Check session storage for auto-saved draft
      try {
        const savedDraft = sessionStorage.getItem("taj_staff_draft_new");
        if (savedDraft) {
          const parsed = JSON.parse(savedDraft);
          setFormData((prev) => ({ ...prev, ...parsed, id: undefined }));
          toast.info(
            lang === "ar" ? "تم استرجاع المسودة غير المحفوظة" : "Recovered uncommitted draft",
          );
        }
      } catch {
        // ignore storage error
      }
    }
  }, [productId, initialData]);

  // Auto-save draft to sessionStorage
  useEffect(() => {
    if (isDirty && !productId) {
      try {
        sessionStorage.setItem("taj_staff_draft_new", JSON.stringify(formData));
      } catch {
        // ignore
      }
    }
  }, [formData, isDirty, productId]);

  // Helper to update form fields
  const updateField = (field: string, value: any) => {
    setIsDirty(true);
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  // Auto slug from English name
  const handleNameEnChange = (val: string) => {
    setIsDirty(true);
    setFormData((prev) => {
      const updates: any = { name_en: val };
      if (!productId && (!prev.slug || prev.slug === toKebab(prev.name_en))) {
        updates.slug = toKebab(val);
      }
      return { ...prev, ...updates };
    });
  };

  const toKebab = (str: string) => {
    return str
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  };

  // Inline Category Creator
  const handleCreateCategory = async () => {
    if (!newCatNameEn.trim() || !newCatNameAr.trim()) {
      toast.error("Please provide category names in both English and Arabic");
      return;
    }
    setCreatingCat(true);
    try {
      const cat = await createStaffCategory({
        data: {
          name_en: newCatNameEn.trim(),
          name_ar: newCatNameAr.trim(),
          branchSlug: "new-damietta",
        },
      });
      setCategories((prev) => [...prev, cat]);
      updateField("category_id", cat.id);
      setNewCatNameEn("");
      setNewCatNameAr("");
      setShowNewCatInput(false);
      toast.success(lang === "ar" ? "تم إضافة القسم الجديد" : "New category created");
    } catch (err: any) {
      toast.error(err.message || "Failed to create category");
    } finally {
      setCreatingCat(false);
    }
  };

  // Image Upload Handler
  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast.error("Image file size must be less than 5MB");
      return;
    }

    const validTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!validTypes.includes(file.type)) {
      toast.error("Only JPEG, PNG, and WebP images are supported");
      return;
    }

    setUploadingImage(true);
    try {
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = (reader.result as string).split(",")[1];
        if (!base64 || !staffUser) return;

        const result = await uploadStaffProductImage({
          data: {
            userId: staffUser.id,
            fileName: file.name,
            fileBase64: base64,
            contentType: file.type as any,
          },
        });

        const newImage = {
          url: result.url,
          alt_en: formData.name_en || file.name,
          alt_ar: formData.name_ar || file.name,
          is_primary: formData.images.length === 0,
          sort_order: formData.images.length,
        };

        updateField("images", [...formData.images, newImage]);
        toast.success("Image uploaded successfully");
      };
      reader.readAsDataURL(file);
    } catch (err: any) {
      console.error("Upload error", err);
      toast.error(err.message || "Image upload failed");
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddManualImageUrl = () => {
    if (!manualImageUrl.trim()) return;
    const newImage = {
      url: manualImageUrl.trim(),
      alt_en: formData.name_en || "Product Image",
      alt_ar: formData.name_ar || "صورة المنتج",
      is_primary: formData.images.length === 0,
      sort_order: formData.images.length,
    };
    updateField("images", [...formData.images, newImage]);
    setManualImageUrl("");
  };

  const handleSetPrimaryImage = (index: number) => {
    const updated = formData.images.map((img, i) => ({
      ...img,
      is_primary: i === index,
    }));
    updateField("images", updated);
  };

  const handleRemoveImage = (index: number) => {
    const updated = formData.images.filter((_, i) => i !== index);
    if (updated.length > 0 && !updated.some((img) => img.is_primary) && updated[0]) {
      updated[0].is_primary = true;
    }
    updateField("images", updated);
  };

  // Option Groups handlers
  const handleAddOptionGroup = () => {
    const newGroup = {
      name_en: "Choose an option",
      name_ar: "اختر الإضافة",
      type: "single" as const,
      is_required: false,
      min_select: 0,
      max_select: 1,
      options: [{ name_en: "Option 1", name_ar: "خيار 1", price_delta: 0, is_default: true }],
    };
    updateField("option_groups", [...formData.option_groups, newGroup]);
  };

  const handleRemoveOptionGroup = (groupIndex: number) => {
    const updated = formData.option_groups.filter((_, i) => i !== groupIndex);
    updateField("option_groups", updated);
  };

  const handleAddOptionItem = (groupIndex: number) => {
    const groups = [...formData.option_groups];
    const target = groups[groupIndex];
    if (target) {
      target.options.push({
        name_en: "New option",
        name_ar: "خيار جديد",
        price_delta: 0,
        is_default: false,
      });
      updateField("option_groups", groups);
    }
  };

  const handleRemoveOptionItem = (groupIndex: number, itemIndex: number) => {
    const groups = [...formData.option_groups];
    const target = groups[groupIndex];
    if (target) {
      target.options = target.options.filter((_, i) => i !== itemIndex);
      updateField("option_groups", groups);
    }
  };

  // Validation Checks
  const validationSummary = useMemo(() => {
    const errors: string[] = [];
    const warnings: string[] = [];

    if (!formData.name_en.trim()) errors.push("English name is required");
    if (!formData.name_ar.trim()) errors.push("Arabic name is required");
    if (!formData.slug.trim()) errors.push("Slug is required");
    if (!formData.category_id) errors.push("Category must be selected");
    if (formData.base_price <= 0) errors.push("Base price must be greater than 0 EGP");

    if (formData.images.length === 0) warnings.push("No product images uploaded");
    if (!formData.description_en.trim() || !formData.description_ar.trim()) {
      warnings.push("Descriptions are incomplete");
    }
    if (!formData.kcal) warnings.push("Nutritional calorie information is missing");

    return {
      isValid: errors.length === 0,
      errors,
      warnings,
    };
  }, [formData]);

  // Save Handler
  const handleSave = async (publishImmediate?: boolean) => {
    if (!staffUser) return;

    if (!validationSummary.isValid) {
      toast.error(validationSummary.errors[0]);
      return;
    }

    setSaving(true);
    try {
      const payload: any = {
        id: formData.id,
        userId: staffUser.id,
        slug: formData.slug,
        sku: formData.sku || null,
        name_en: formData.name_en,
        name_ar: formData.name_ar,
        description_en: formData.description_en || null,
        description_ar: formData.description_ar || null,
        category_id: formData.category_id || null,
        base_price: Math.round(formData.base_price),
        compare_at_price: formData.compare_at_price ? Math.round(formData.compare_at_price) : null,
        cost_price: formData.cost_price ? Math.round(formData.cost_price) : null,
        kcal: formData.kcal || null,
        protein_g: formData.protein_g || null,
        carbs_g: formData.carbs_g || null,
        fat_g: formData.fat_g || null,
        serving_size: formData.serving_size || null,
        allergens: formData.allergens,
        dietary_tags: formData.dietary_tags,
        spice_level: formData.spice_level,
        prep_time_min: formData.prep_time_min,
        badges: formData.badges,
        is_available: formData.is_available,
        is_published: publishImmediate !== undefined ? publishImmediate : formData.is_published,
        initial_rating: formData.initial_rating,
        initial_rating_count: formData.initial_rating_count,
        images: formData.images,
        option_groups: formData.option_groups,
      };

      await saveStaffProduct({ data: payload });

      sessionStorage.removeItem("taj_staff_draft_new");
      toast.success(
        payload.is_published
          ? lang === "ar"
            ? "تم نشر المنتج بنجاح!"
            : "Product published successfully!"
          : lang === "ar"
            ? "تم حفظ المنتج كمسودة"
            : "Product saved as draft",
      );
      onSaved();
      onClose();
    } catch (err: any) {
      console.error("Save error", err);
      toast.error(err.message || "Failed to save product");
    } finally {
      setSaving(false);
    }
  };

  const handleClose = () => {
    if (isDirty) {
      const confirmed = window.confirm(
        lang === "ar"
          ? "لديك تغييرات غير محفوظة. هل أنت متأكد من الإغلاق؟"
          : "You have unsaved changes. Are you sure you want to close?",
      );
      if (!confirmed) return;
    }
    onClose();
  };

  if (loading) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md">
        <div className="flex flex-col items-center gap-3 rounded-3xl glass-card p-8">
          <div className="size-10 animate-spin rounded-full border-4 border-accent border-t-transparent" />
          <p className="text-xs font-bold text-muted-foreground">Loading product details…</p>
        </div>
      </div>
    );
  }

  // Margin calculation for pricing step
  const grossProfit =
    formData.cost_price && formData.base_price ? formData.base_price - formData.cost_price : null;
  const marginPercent =
    grossProfit !== null && formData.base_price > 0
      ? Math.round((grossProfit / formData.base_price) * 100)
      : null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-background/95 backdrop-blur-xl lg:px-8 lg:py-6">
      <div className="mx-auto flex h-full w-full max-w-7xl flex-col overflow-hidden rounded-3xl border border-border/80 glass-card shadow-2xl">
        {/* Wizard Top Header */}
        <div className="flex h-18 items-center justify-between border-b border-border/60 px-6">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-2xl bg-accent/20 text-accent ring-1 ring-accent/30">
              <Sparkles className="size-5" />
            </div>
            <div>
              <h2 className="text-base font-black tracking-tight text-foreground">
                {productId
                  ? lang === "ar"
                    ? "تعديل المنتج"
                    : "Edit Product"
                  : lang === "ar"
                    ? "إضافة منتج جديد"
                    : "Add New Product"}
              </h2>
              <p className="text-xs text-muted-foreground">
                {lang === "ar"
                  ? "معالج إدخال المنتجات المتقدم مع التحقق المباشر"
                  : "Comprehensive enterprise product configuration"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {isDirty && (
              <span className="hidden items-center gap-1.5 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-[11px] font-bold text-amber-500 sm:flex">
                <span className="size-1.5 rounded-full bg-amber-500 animate-pulse" />
                {lang === "ar" ? "تغييرات غير محفوظة" : "Unsaved changes"}
              </span>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="tap flex size-9 items-center justify-center rounded-xl border border-border bg-background/60 text-muted-foreground hover:bg-background hover:text-foreground"
            >
              <X className="size-5" />
            </button>
          </div>
        </div>

        {/* Wizard Step Progression Bar */}
        <div className="overflow-x-auto border-b border-border/50 bg-background/40 px-6 py-2.5 scrollbar-none">
          <div className="flex min-w-max items-center gap-2">
            {STEPS.map((s) => {
              const isActive = currentStep === s.id;
              const isPast = currentStep > s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setCurrentStep(s.id)}
                  className={cn(
                    "tap flex items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-bold transition-all",
                    isActive
                      ? "bg-accent text-accent-foreground shadow-sm"
                      : isPast
                        ? "bg-accent/15 text-foreground hover:bg-accent/25"
                        : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
                  )}
                >
                  <span
                    className={cn(
                      "flex size-5 items-center justify-center rounded-full text-[10px]",
                      isActive
                        ? "bg-accent-foreground text-accent"
                        : isPast
                          ? "bg-accent text-accent-foreground"
                          : "bg-muted text-muted-foreground",
                    )}
                  >
                    {isPast ? <Check className="size-3 stroke-[3]" /> : s.id}
                  </span>
                  <span>{lang === "ar" ? s.label_ar : s.label_en}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Wizard Step Body */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ opacity: 0, x: dir === "rtl" ? -12 : 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir === "rtl" ? 12 : -12 }}
              transition={{ duration: 0.2 }}
              className="mx-auto max-w-4xl space-y-6"
            >
              {/* STEP 1: BASICS */}
              {currentStep === 1 && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-border/60 glass-1 p-6 space-y-4">
                    <h3 className="text-sm font-black uppercase tracking-wider text-accent">
                      {lang === "ar" ? "1. البيانات الأساسية للمنتج" : "1. Product Identity"}
                    </h3>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground">
                          {lang === "ar" ? "الاسم بالإنجليزية (Name EN)" : "English Name"} *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.name_en}
                          onChange={(e) => handleNameEnChange(e.target.value)}
                          placeholder="e.g. Chicken Butter Masala"
                          className="w-full rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-sm font-medium outline-hidden focus:border-accent focus:ring-1 focus:ring-accent"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground">
                          {lang === "ar" ? "الاسم بالعربية (Name AR)" : "Arabic Name"} *
                        </label>
                        <input
                          type="text"
                          required
                          dir="rtl"
                          value={formData.name_ar}
                          onChange={(e) => updateField("name_ar", e.target.value)}
                          placeholder="مثال: دجاج بالزبدة والماسالا"
                          className="w-full rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-sm font-medium outline-hidden focus:border-accent focus:ring-1 focus:ring-accent"
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground">
                          {lang === "ar" ? "الرابط اللطيف (Slug)" : "URL Slug"} *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.slug}
                          onChange={(e) => updateField("slug", toKebab(e.target.value))}
                          placeholder="chicken-butter-masala"
                          className="w-full rounded-xl border border-border bg-background/60 px-3.5 py-2.5 font-mono text-xs font-bold outline-hidden focus:border-accent focus:ring-1 focus:ring-accent"
                        />
                        <p className="text-[10px] text-muted-foreground">
                          {lang === "ar"
                            ? "يستخدم في رابط الصفحة للمنتج"
                            : "Unique identifier used in URL routing"}
                        </p>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground">
                          {lang === "ar" ? "رمز التخزين (SKU)" : "SKU (Stock Keeping Unit)"}
                        </label>
                        <input
                          type="text"
                          value={formData.sku}
                          onChange={(e) => updateField("sku", e.target.value.toUpperCase())}
                          placeholder="TAJ-CHK-001"
                          className="w-full rounded-xl border border-border bg-background/60 px-3.5 py-2.5 font-mono text-xs font-bold outline-hidden focus:border-accent focus:ring-1 focus:ring-accent"
                        />
                      </div>
                    </div>

                    {/* Category Selection with Quick Add */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label className="text-xs font-bold text-foreground">
                          {lang === "ar" ? "القسم الرئيسي (Category)" : "Category"} *
                        </label>
                        <button
                          type="button"
                          onClick={() => setShowNewCatInput(!showNewCatInput)}
                          className="text-[11px] font-bold text-accent hover:underline flex items-center gap-1"
                        >
                          <Plus className="size-3" />
                          {lang === "ar" ? "+ قسم جديد سريع" : "+ Quick New Category"}
                        </button>
                      </div>

                      <select
                        value={formData.category_id}
                        onChange={(e) => updateField("category_id", e.target.value)}
                        className="w-full rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-sm font-medium outline-hidden focus:border-accent focus:ring-1 focus:ring-accent"
                      >
                        <option value="">
                          {lang === "ar" ? "— اختر القسم —" : "— Select Category —"}
                        </option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {lang === "ar" ? c.name_ar : c.name_en}
                          </option>
                        ))}
                      </select>

                      {/* Inline Category Creator */}
                      {showNewCatInput && (
                        <div className="mt-3 rounded-xl border border-accent/30 bg-accent/5 p-3.5 space-y-3">
                          <p className="text-xs font-bold text-foreground">
                            {lang === "ar" ? "إنشاء قسم جديد سريع:" : "Create quick category:"}
                          </p>
                          <div className="grid gap-2 sm:grid-cols-2">
                            <input
                              type="text"
                              placeholder="Category Name EN"
                              value={newCatNameEn}
                              onChange={(e) => setNewCatNameEn(e.target.value)}
                              className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs"
                            />
                            <input
                              type="text"
                              dir="rtl"
                              placeholder="اسم القسم بالعربية"
                              value={newCatNameAr}
                              onChange={(e) => setNewCatNameAr(e.target.value)}
                              className="rounded-lg border border-border bg-background px-3 py-1.5 text-xs"
                            />
                          </div>
                          <div className="flex justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setShowNewCatInput(false)}
                              className="rounded-lg px-3 py-1 text-xs font-bold text-muted-foreground"
                            >
                              {lang === "ar" ? "إلغاء" : "Cancel"}
                            </button>
                            <button
                              type="button"
                              disabled={creatingCat}
                              onClick={handleCreateCategory}
                              className="tap rounded-lg bg-accent px-4 py-1 text-xs font-bold text-accent-foreground"
                            >
                              {creatingCat ? "Saving…" : lang === "ar" ? "إضافة" : "Add"}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 2: DESCRIPTION */}
              {currentStep === 2 && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-border/60 glass-1 p-6 space-y-4">
                    <h3 className="text-sm font-black uppercase tracking-wider text-accent">
                      {lang === "ar" ? "2. الوصف التفصيلي للمنتج" : "2. Product Descriptions"}
                    </h3>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold text-foreground">
                          {lang === "ar"
                            ? "الوصف بالإنجليزية (Description EN)"
                            : "English Description"}
                        </label>
                        <span className="text-[10px] text-muted-foreground">
                          {formData.description_en.length}/1000
                        </span>
                      </div>
                      <textarea
                        rows={4}
                        maxLength={1000}
                        value={formData.description_en}
                        onChange={(e) => updateField("description_en", e.target.value)}
                        placeholder="Succulent pieces of marinated chicken simmered in a rich tomato, butter, and cream sauce with aromatic fenugreek."
                        className="w-full rounded-xl border border-border bg-background/60 p-3.5 text-sm font-medium outline-hidden focus:border-accent focus:ring-1 focus:ring-accent"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center">
                        <label className="text-xs font-bold text-foreground">
                          {lang === "ar" ? "الوصف بالعربية (Description AR)" : "Arabic Description"}
                        </label>
                        <span className="text-[10px] text-muted-foreground">
                          {formData.description_ar.length}/1000
                        </span>
                      </div>
                      <textarea
                        rows={4}
                        maxLength={1000}
                        dir="rtl"
                        value={formData.description_ar}
                        onChange={(e) => updateField("description_ar", e.target.value)}
                        placeholder="قطع دجاج متبلة ومطهوة في صلصة الطماطم الغنية بالزبدة والكريمة مع الحلبة والتوابل الهندية العريقة."
                        className="w-full rounded-xl border border-border bg-background/60 p-3.5 text-sm font-medium outline-hidden focus:border-accent focus:ring-1 focus:ring-accent"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: IMAGES */}
              {currentStep === 3 && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-border/60 glass-1 p-6 space-y-5">
                    <h3 className="text-sm font-black uppercase tracking-wider text-accent">
                      {lang === "ar" ? "3. صور المنتج والوسائط" : "3. Product Media"}
                    </h3>

                    {/* Upload Box */}
                    <div className="rounded-2xl border-2 border-dashed border-border/80 bg-background/40 p-6 text-center hover:border-accent/50 transition-colors">
                      <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-accent/15 text-accent">
                        <Upload className="size-6" />
                      </div>
                      <p className="mt-2 text-xs font-bold text-foreground">
                        {lang === "ar"
                          ? "اسحب وأفلت الصورة هنا أو اختر ملف"
                          : "Upload high-res photography"}
                      </p>
                      <p className="text-[11px] text-muted-foreground mt-0.5">
                        JPEG, PNG, WebP (Max 5MB)
                      </p>
                      <label className="tap mt-3 inline-flex cursor-pointer items-center justify-center rounded-xl bg-accent px-4 py-2 text-xs font-black text-accent-foreground shadow-sm">
                        {uploadingImage
                          ? "Uploading…"
                          : lang === "ar"
                            ? "اختيار صورة من الجهاز"
                            : "Select File"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/webp"
                          disabled={uploadingImage}
                          onChange={handleImageFileChange}
                          className="hidden"
                        />
                      </label>
                    </div>

                    {/* Or URL Paste */}
                    <div className="flex gap-2">
                      <input
                        type="url"
                        placeholder="Or paste external image URL…"
                        value={manualImageUrl}
                        onChange={(e) => setManualImageUrl(e.target.value)}
                        className="flex-1 rounded-xl border border-border bg-background/60 px-3.5 py-2 text-xs font-medium outline-hidden focus:border-accent"
                      />
                      <button
                        type="button"
                        onClick={handleAddManualImageUrl}
                        className="tap rounded-xl border border-border bg-background/80 px-4 py-2 text-xs font-bold hover:bg-background"
                      >
                        {lang === "ar" ? "إضافة رابط" : "Add URL"}
                      </button>
                    </div>

                    {/* Images Gallery */}
                    <div className="space-y-3">
                      <h4 className="text-xs font-bold text-foreground">
                        {lang === "ar" ? "الصور المرفوعة" : "Configured Images"} (
                        {formData.images.length})
                      </h4>

                      {formData.images.length === 0 ? (
                        <p className="rounded-xl border border-dashed border-border/60 p-4 text-center text-xs text-muted-foreground">
                          {lang === "ar" ? "لا توجد صور مضافة بعد" : "No images uploaded yet."}
                        </p>
                      ) : (
                        <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
                          {formData.images.map((img, idx) => (
                            <div
                              key={idx}
                              className="group relative flex flex-col overflow-hidden rounded-2xl border border-border/80 glass-2"
                            >
                              <div className="relative aspect-[4/3] w-full overflow-hidden bg-black/10">
                                <img
                                  src={img.url}
                                  alt={img.alt_en}
                                  className="h-full w-full object-cover"
                                />
                                {img.is_primary && (
                                  <span className="absolute top-2 start-2 rounded-full bg-accent px-2.5 py-0.5 text-[10px] font-black text-accent-foreground shadow-md">
                                    {lang === "ar" ? "الرئيسية" : "Primary"}
                                  </span>
                                )}
                              </div>

                              <div className="p-3 space-y-2">
                                <div className="flex items-center justify-between">
                                  {!img.is_primary && (
                                    <button
                                      type="button"
                                      onClick={() => handleSetPrimaryImage(idx)}
                                      className="text-[11px] font-bold text-accent hover:underline"
                                    >
                                      {lang === "ar" ? "تعيين كرئيسية" : "Set as primary"}
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveImage(idx)}
                                    className="tap ms-auto flex size-7 items-center justify-center rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20"
                                    title="Delete image"
                                  >
                                    <Trash2 className="size-3.5" />
                                  </button>
                                </div>

                                <input
                                  type="text"
                                  placeholder="Alt Text (EN)"
                                  value={img.alt_en}
                                  onChange={(e) => {
                                    const updated = [...formData.images];
                                    if (updated[idx]) {
                                      updated[idx].alt_en = e.target.value;
                                      updateField("images", updated);
                                    }
                                  }}
                                  className="w-full rounded-lg border border-border bg-background/50 px-2 py-1 text-[11px]"
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 4: PRICING */}
              {currentStep === 4 && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-border/60 glass-1 p-6 space-y-5">
                    <h3 className="text-sm font-black uppercase tracking-wider text-accent">
                      {lang === "ar" ? "4. التسعير وهامش الربح" : "4. Pricing & Margins"}
                    </h3>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground">
                          {lang === "ar" ? "سعر البيع الأساسي (EGP)" : "Base Selling Price (EGP)"} *
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            min="1"
                            value={formData.base_price}
                            onChange={(e) => updateField("base_price", Number(e.target.value))}
                            className="w-full rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-base font-black outline-hidden focus:border-accent focus:ring-1 focus:ring-accent"
                          />
                          <span className="absolute end-3.5 top-3 text-xs font-bold text-muted-foreground">
                            EGP
                          </span>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground">
                          {lang === "ar"
                            ? "السعر قبل الخصم (اختياري)"
                            : "Compare-At Price (Optional)"}
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            min="0"
                            value={formData.compare_at_price ?? ""}
                            onChange={(e) =>
                              updateField(
                                "compare_at_price",
                                e.target.value ? Number(e.target.value) : null,
                              )
                            }
                            placeholder="e.g. 180"
                            className="w-full rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-base font-medium outline-hidden focus:border-accent focus:ring-1 focus:ring-accent"
                          />
                          <span className="absolute end-3.5 top-3 text-xs font-bold text-muted-foreground">
                            EGP
                          </span>
                        </div>
                        {formData.compare_at_price &&
                          formData.compare_at_price > formData.base_price && (
                            <p className="text-[11px] font-bold text-emerald-500">
                              {lang === "ar"
                                ? `خصم ${Math.round(
                                    ((formData.compare_at_price - formData.base_price) /
                                      formData.compare_at_price) *
                                      100,
                                  )}% للعميل`
                                : `Displays as ${Math.round(
                                    ((formData.compare_at_price - formData.base_price) /
                                      formData.compare_at_price) *
                                      100,
                                  )}% OFF badge in menu`}
                            </p>
                          )}
                      </div>
                    </div>

                    {/* Cost Price (Owner & Admin only) */}
                    {canSeeCostPrice ? (
                      <div className="rounded-2xl border border-accent/20 bg-accent/5 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-black text-foreground flex items-center gap-1.5">
                            <DollarSign className="size-4 text-accent" />
                            {lang === "ar"
                              ? "سعر التكلفة (سري — للمدير والمالك فقط)"
                              : "Cost Price (Confidential — Owner/Admin Only)"}
                          </span>
                          <span className="text-[10px] rounded-md bg-accent/20 px-2 py-0.5 font-mono font-bold text-accent">
                            CONFIDENTIAL
                          </span>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3 items-center">
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-muted-foreground">
                              {lang === "ar" ? "سعر التكلفة (EGP)" : "Cost Price (EGP)"}
                            </label>
                            <input
                              type="number"
                              min="0"
                              value={formData.cost_price ?? ""}
                              onChange={(e) =>
                                updateField(
                                  "cost_price",
                                  e.target.value ? Number(e.target.value) : null,
                                )
                              }
                              placeholder="e.g. 60"
                              className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm font-bold"
                            />
                          </div>

                          {grossProfit !== null && (
                            <div className="rounded-xl bg-background/80 p-3 text-center">
                              <p className="text-[10px] text-muted-foreground">
                                {lang === "ar" ? "مجمل الربح" : "Gross Profit"}
                              </p>
                              <p className="text-sm font-black text-emerald-500">
                                +{grossProfit} EGP
                              </p>
                            </div>
                          )}

                          {marginPercent !== null && (
                            <div className="rounded-xl bg-background/80 p-3 text-center">
                              <p className="text-[10px] text-muted-foreground">
                                {lang === "ar" ? "هامش الربح" : "Profit Margin"}
                              </p>
                              <p className="text-sm font-black text-accent">{marginPercent}%</p>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-border/40 bg-muted/20 p-3 text-xs text-muted-foreground">
                        {lang === "ar"
                          ? "سعر التكلفة متاح فقط لرتبة المالك والمدير العام."
                          : "Cost price is restricted to Owner/Admin roles."}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 5: NUTRITION & DETAILS */}
              {currentStep === 5 && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-border/60 glass-1 p-6 space-y-5">
                    <h3 className="text-sm font-black uppercase tracking-wider text-accent">
                      {lang === "ar"
                        ? "5. القيم الغذائية والحساسية"
                        : "5. Nutrition, Allergens & Tags"}
                    </h3>

                    {/* Macros */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          {lang === "ar" ? "السعرات (kcal)" : "Calories (kcal)"}
                        </label>
                        <input
                          type="number"
                          value={formData.kcal ?? ""}
                          onChange={(e) =>
                            updateField("kcal", e.target.value ? Number(e.target.value) : null)
                          }
                          placeholder="e.g. 520"
                          className="w-full rounded-xl border border-border bg-background/60 p-2 text-xs font-bold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          {lang === "ar" ? "بروتين (g)" : "Protein (g)"}
                        </label>
                        <input
                          type="number"
                          value={formData.protein_g ?? ""}
                          onChange={(e) =>
                            updateField("protein_g", e.target.value ? Number(e.target.value) : null)
                          }
                          placeholder="38"
                          className="w-full rounded-xl border border-border bg-background/60 p-2 text-xs font-bold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          {lang === "ar" ? "كارب (g)" : "Carbs (g)"}
                        </label>
                        <input
                          type="number"
                          value={formData.carbs_g ?? ""}
                          onChange={(e) =>
                            updateField("carbs_g", e.target.value ? Number(e.target.value) : null)
                          }
                          placeholder="18"
                          className="w-full rounded-xl border border-border bg-background/60 p-2 text-xs font-bold"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          {lang === "ar" ? "دهون (g)" : "Fat (g)"}
                        </label>
                        <input
                          type="number"
                          value={formData.fat_g ?? ""}
                          onChange={(e) =>
                            updateField("fat_g", e.target.value ? Number(e.target.value) : null)
                          }
                          placeholder="22"
                          className="w-full rounded-xl border border-border bg-background/60 p-2 text-xs font-bold"
                        />
                      </div>
                      <div className="col-span-2 sm:col-span-1 space-y-1">
                        <label className="text-[11px] font-bold text-muted-foreground">
                          {lang === "ar" ? "حجم الوجبة" : "Serving"}
                        </label>
                        <input
                          type="text"
                          value={formData.serving_size}
                          onChange={(e) => updateField("serving_size", e.target.value)}
                          placeholder="350g"
                          className="w-full rounded-xl border border-border bg-background/60 p-2 text-xs font-bold"
                        />
                      </div>
                    </div>

                    {/* Spice Level & Prep Time */}
                    <div className="grid gap-4 sm:grid-cols-2 pt-2">
                      <div className="space-y-2">
                        <label className="text-xs font-bold text-foreground">
                          {lang === "ar" ? "مستوى الحرارة والسبايسي" : "Spice Level"}
                        </label>
                        <div className="grid grid-cols-4 gap-2">
                          {[
                            { level: 0, label: "0 (None)" },
                            { level: 1, label: "1 (Mild 🌶️)" },
                            { level: 2, label: "2 (Med 🌶️🌶️)" },
                            { level: 3, label: "3 (Hot 🔥)" },
                          ].map((sp) => (
                            <button
                              key={sp.level}
                              type="button"
                              onClick={() => updateField("spice_level", sp.level)}
                              className={cn(
                                "tap rounded-xl border p-2 text-center text-xs font-bold transition-all",
                                formData.spice_level === sp.level
                                  ? "border-accent bg-accent/20 text-accent font-black"
                                  : "border-border bg-background/50 text-muted-foreground",
                              )}
                            >
                              {sp.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground">
                          {lang === "ar" ? "وقت التحضير المتوقع (بالدقائق)" : "Prep Time (minutes)"}
                        </label>
                        <input
                          type="number"
                          min="1"
                          max="180"
                          value={formData.prep_time_min}
                          onChange={(e) => updateField("prep_time_min", Number(e.target.value))}
                          className="w-full rounded-xl border border-border bg-background/60 p-2 text-xs font-bold"
                        />
                      </div>
                    </div>

                    {/* Dietary Tags */}
                    <div className="space-y-2 pt-2">
                      <label className="text-xs font-bold text-foreground">
                        {lang === "ar" ? "التصنيفات الغذائية" : "Dietary Attributes"}
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {DIETARY_OPTIONS.map((tag) => {
                          const selected = formData.dietary_tags.includes(tag.id);
                          return (
                            <button
                              key={tag.id}
                              type="button"
                              onClick={() => {
                                const next = selected
                                  ? formData.dietary_tags.filter((t) => t !== tag.id)
                                  : [...formData.dietary_tags, tag.id];
                                updateField("dietary_tags", next);
                              }}
                              className={cn(
                                "tap rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors",
                                selected
                                  ? "border-accent bg-accent/20 text-accent"
                                  : "border-border bg-background/50 text-muted-foreground hover:bg-background",
                              )}
                            >
                              {lang === "ar" ? tag.label_ar : tag.label_en}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Allergens Checklist */}
                    <div className="space-y-2 pt-2">
                      <label className="text-xs font-bold text-foreground">
                        {lang === "ar" ? "مسببات الحساسية (Allergens)" : "Allergens Checklist"}
                      </label>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {ALLERGEN_OPTIONS.map((all) => {
                          const checked = formData.allergens.includes(all.id);
                          return (
                            <label
                              key={all.id}
                              className={cn(
                                "flex cursor-pointer items-center gap-2 rounded-xl border p-2.5 text-xs transition-colors",
                                checked
                                  ? "border-rose-500/40 bg-rose-500/10 text-rose-500 font-bold"
                                  : "border-border bg-background/50 text-muted-foreground hover:bg-background",
                              )}
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => {
                                  const next = checked
                                    ? formData.allergens.filter((a) => a !== all.id)
                                    : [...formData.allergens, all.id];
                                  updateField("allergens", next);
                                }}
                                className="size-4 rounded-md border-border text-rose-500"
                              />
                              <span>{lang === "ar" ? all.label_ar : all.label_en}</span>
                            </label>
                          );
                        })}
                      </div>
                    </div>

                    {/* Badges */}
                    <div className="space-y-2 pt-2">
                      <label className="text-xs font-bold text-foreground">
                        {lang === "ar" ? "شارات التمييز (Badges)" : "Marketing Badges"}
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {BADGE_PRESETS.map((badge) => {
                          const selected = formData.badges.includes(badge.id);
                          return (
                            <button
                              key={badge.id}
                              type="button"
                              onClick={() => {
                                const next = selected
                                  ? formData.badges.filter((b) => b !== badge.id)
                                  : [...formData.badges, badge.id];
                                updateField("badges", next);
                              }}
                              className={cn(
                                "tap rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors",
                                selected
                                  ? "border-accent bg-accent text-accent-foreground shadow-sm"
                                  : "border-border bg-background/50 text-muted-foreground hover:bg-background",
                              )}
                            >
                              {lang === "ar" ? badge.label_ar : badge.label_en}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 6: OPTIONS & VARIANTS */}
              {currentStep === 6 && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-border/60 glass-1 p-6 space-y-5">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-black uppercase tracking-wider text-accent">
                        {lang === "ar"
                          ? "6. الخيارات والإضافات (Customizations)"
                          : "6. Options & Customizations"}
                      </h3>
                      <button
                        type="button"
                        onClick={handleAddOptionGroup}
                        className="tap inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 py-1.5 text-xs font-black text-accent-foreground"
                      >
                        <Plus className="size-3.5" />
                        {lang === "ar" ? "+ مجموعة خيارات جديدة" : "+ Add Option Group"}
                      </button>
                    </div>

                    {formData.option_groups.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-border/80 p-8 text-center">
                        <Layers className="mx-auto size-8 text-muted-foreground/40" />
                        <p className="mt-2 text-xs font-bold text-foreground">
                          {lang === "ar"
                            ? "لا توجد خيارات أو إضافات مخصصة"
                            : "No option groups configured"}
                        </p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          {lang === "ar"
                            ? "أضف مجموعات مثل: الحجم (عادي / كبير)، نوع الخبز، أو إضافات الجبن"
                            : "Create customization groups like Size, Spice Level, or Extra Toppings"}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {formData.option_groups.map((group, gIdx) => (
                          <div
                            key={gIdx}
                            className="rounded-2xl border border-border/80 glass-2 p-4 space-y-4"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-xs font-black text-accent">
                                #{gIdx + 1} {group.name_en} / {group.name_ar}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveOptionGroup(gIdx)}
                                className="tap flex size-7 items-center justify-center rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20"
                                title="Remove group"
                              >
                                <Trash2 className="size-3.5" />
                              </button>
                            </div>

                            <div className="grid gap-3 sm:grid-cols-2">
                              <input
                                type="text"
                                placeholder="Group Name EN (e.g. Choose Sauce)"
                                value={group.name_en}
                                onChange={(e) => {
                                  const groups = [...formData.option_groups];
                                  const g = groups[gIdx];
                                  if (g) {
                                    g.name_en = e.target.value;
                                    updateField("option_groups", groups);
                                  }
                                }}
                                className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold"
                              />
                              <input
                                type="text"
                                dir="rtl"
                                placeholder="اسم المجموعة بالعربية (مثل: اختر الصوص)"
                                value={group.name_ar}
                                onChange={(e) => {
                                  const groups = [...formData.option_groups];
                                  const g = groups[gIdx];
                                  if (g) {
                                    g.name_ar = e.target.value;
                                    updateField("option_groups", groups);
                                  }
                                }}
                                className="rounded-xl border border-border bg-background px-3 py-1.5 text-xs font-bold"
                              />
                            </div>

                            <div className="flex flex-wrap items-center gap-4 text-xs font-bold">
                              <label className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={group.is_required}
                                  onChange={(e) => {
                                    const groups = [...formData.option_groups];
                                    const g = groups[gIdx];
                                    if (g) {
                                      g.is_required = e.target.checked;
                                      updateField("option_groups", groups);
                                    }
                                  }}
                                  className="size-4 rounded-md border-border"
                                />
                                <span>{lang === "ar" ? "اختيار إجباري؟" : "Required Choice"}</span>
                              </label>

                              <div className="flex items-center gap-2">
                                <span className="text-muted-foreground">
                                  {lang === "ar" ? "النوع:" : "Type:"}
                                </span>
                                <select
                                  value={group.type}
                                  onChange={(e) => {
                                    const groups = [...formData.option_groups];
                                    const g = groups[gIdx];
                                    if (g) {
                                      g.type = e.target.value as any;
                                      g.max_select = e.target.value === "single" ? 1 : 5;
                                      updateField("option_groups", groups);
                                    }
                                  }}
                                  className="rounded-lg border border-border bg-background px-2 py-1 text-xs"
                                >
                                  <option value="single">Single select (Radio)</option>
                                  <option value="multiple">Multi select (Checkbox)</option>
                                </select>
                              </div>
                            </div>

                            {/* Option Items */}
                            <div className="space-y-2 pt-2 border-t border-border/50">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-bold text-muted-foreground">
                                  {lang === "ar"
                                    ? "الخيارات المتاحة داخل المجموعة"
                                    : "Options in this group"}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleAddOptionItem(gIdx)}
                                  className="text-[11px] font-bold text-accent hover:underline"
                                >
                                  + Add Item
                                </button>
                              </div>

                              {group.options.map((opt, oIdx) => (
                                <div key={oIdx} className="flex items-center gap-2">
                                  <input
                                    type="text"
                                    placeholder="Option EN"
                                    value={opt.name_en}
                                    onChange={(e) => {
                                      const groups = [...formData.option_groups];
                                      const g = groups[gIdx];
                                      const o = g?.options[oIdx];
                                      if (o) {
                                        o.name_en = e.target.value;
                                        updateField("option_groups", groups);
                                      }
                                    }}
                                    className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs"
                                  />
                                  <input
                                    type="text"
                                    dir="rtl"
                                    placeholder="الخيار بالعربية"
                                    value={opt.name_ar}
                                    onChange={(e) => {
                                      const groups = [...formData.option_groups];
                                      const g = groups[gIdx];
                                      const o = g?.options[oIdx];
                                      if (o) {
                                        o.name_ar = e.target.value;
                                        updateField("option_groups", groups);
                                      }
                                    }}
                                    className="flex-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs"
                                  />
                                  <div className="flex w-24 items-center rounded-lg border border-border bg-background px-2">
                                    <span className="text-[10px] text-muted-foreground">+</span>
                                    <input
                                      type="number"
                                      placeholder="0"
                                      value={opt.price_delta}
                                      onChange={(e) => {
                                        const groups = [...formData.option_groups];
                                        const g = groups[gIdx];
                                        const o = g?.options[oIdx];
                                        if (o) {
                                          o.price_delta = Number(e.target.value);
                                          updateField("option_groups", groups);
                                        }
                                      }}
                                      className="w-full bg-transparent px-1 py-1 text-xs font-bold text-end"
                                    />
                                    <span className="text-[10px] text-muted-foreground">EGP</span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveOptionItem(gIdx, oIdx)}
                                    className="tap text-destructive p-1"
                                    title="Delete option"
                                  >
                                    <X className="size-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* STEP 7: AVAILABILITY & BRANCHES */}
              {currentStep === 7 && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-border/60 glass-1 p-6 space-y-5">
                    <h3 className="text-sm font-black uppercase tracking-wider text-accent">
                      {lang === "ar"
                        ? "7. التوفر في الفروع والمخزون"
                        : "7. Availability & Branch Distribution"}
                    </h3>

                    <div className="flex items-center justify-between rounded-2xl border border-border bg-background/50 p-4">
                      <div>
                        <p className="text-xs font-black text-foreground">
                          {lang === "ar"
                            ? "متاح للطلب العام (General Availability)"
                            : "General Availability"}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {lang === "ar"
                            ? "عند التعطيل، يظهر المنتج كـ (نفذت الكمية Sold Out)"
                            : "When disabled, item is displayed as Sold Out across all channels"}
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={formData.is_available}
                        onChange={(e) => updateField("is_available", e.target.checked)}
                        className="size-6 rounded-md border-border text-accent focus:ring-accent"
                      />
                    </div>

                    <div className="space-y-3 pt-2">
                      <p className="text-xs font-bold text-foreground">
                        {lang === "ar" ? "توفر المنتج حسب الفرع:" : "Branch specific availability:"}
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="flex items-center justify-between rounded-xl border border-border bg-background/50 p-3">
                          <span className="text-xs font-bold text-foreground">
                            {lang === "ar" ? "فرع دمياط الجديدة" : "New Damietta Branch"}
                          </span>
                          <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">
                            Available
                          </span>
                        </div>
                        <div className="flex items-center justify-between rounded-xl border border-border bg-background/50 p-3">
                          <span className="text-xs font-bold text-foreground">
                            {lang === "ar" ? "فرع رأس البر" : "Ras El Bar Branch"}
                          </span>
                          <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-500">
                            Available
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 8: RATING */}
              {currentStep === 8 && (
                <div className="space-y-6">
                  <div className="rounded-2xl border border-border/60 glass-1 p-6 space-y-5">
                    <h3 className="text-sm font-black uppercase tracking-wider text-accent">
                      {lang === "ar" ? "8. التقييمات ومراجعات العملاء" : "8. Reviews & Ratings"}
                    </h3>

                    <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-4 text-xs text-foreground space-y-1.5">
                      <p className="font-bold flex items-center gap-1.5 text-blue-400">
                        <Star className="size-4" />
                        {lang === "ar"
                          ? "نظام تقييم حقيقي يعتمد على الطلبات"
                          : "Verified Customer Ratings"}
                      </p>
                      <p className="text-[11px] text-muted-foreground leading-relaxed">
                        {lang === "ar"
                          ? "يحسب النظام متوسط تقييم المنتج تلقائياً من الطلبات المكتملة فقط. للمنتجات الجديدة كلياً، يمكنك تعيين تقييم أولي مؤقت يُستبدل تلقائياً بمجرد استلام تقييمات العملاء الحقيقية."
                          : "Ratings are dynamically computed from verified delivered orders. For brand new menu items, you can specify an initial seed rating which will automatically be replaced as genuine customer reviews arrive."}
                      </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground">
                          {lang === "ar"
                            ? "التقييم الأولي (من 1 إلى 5)"
                            : "Initial Seed Rating (1.0 - 5.0)"}
                        </label>
                        <input
                          type="number"
                          step="0.1"
                          min="1"
                          max="5"
                          value={formData.initial_rating ?? ""}
                          onChange={(e) =>
                            updateField(
                              "initial_rating",
                              e.target.value ? Number(e.target.value) : null,
                            )
                          }
                          placeholder="e.g. 4.9"
                          className="w-full rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-sm font-bold"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-xs font-bold text-foreground">
                          {lang === "ar" ? "عدد التقييمات الأولي" : "Initial Rating Count"}
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={formData.initial_rating_count}
                          onChange={(e) =>
                            updateField("initial_rating_count", Number(e.target.value))
                          }
                          placeholder="e.g. 15"
                          className="w-full rounded-xl border border-border bg-background/60 px-3.5 py-2.5 text-sm font-bold"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 9: REVIEW & LIVE PREVIEW */}
              {currentStep === 9 && (
                <div className="space-y-6">
                  {/* Validation Checklist */}
                  <div className="rounded-2xl border border-border/60 glass-1 p-6 space-y-3">
                    <h3 className="text-sm font-black uppercase tracking-wider text-accent">
                      {lang === "ar" ? "فحص الجاهزية والتحقق" : "Validation Checklist"}
                    </h3>

                    {validationSummary.errors.length > 0 && (
                      <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 space-y-1 text-xs text-rose-500">
                        {validationSummary.errors.map((err, i) => (
                          <div key={i} className="flex items-center gap-1.5 font-bold">
                            <AlertCircle className="size-3.5" />
                            <span>{err}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {validationSummary.warnings.length > 0 && (
                      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 space-y-1 text-xs text-amber-500">
                        {validationSummary.warnings.map((warn, i) => (
                          <div key={i} className="flex items-center gap-1.5 font-medium">
                            <span className="size-1.5 rounded-full bg-amber-500" />
                            <span>{warn}</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {validationSummary.isValid && validationSummary.warnings.length === 0 && (
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-500">
                        <CheckCircle2 className="size-4" />
                        <span>
                          {lang === "ar"
                            ? "جميع البيانات مكتملة وجاهزة للنشر!"
                            : "All fields complete and validated!"}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Interactive Live Storefront Card Preview */}
                  <div className="rounded-2xl border border-border/60 glass-1 p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h4 className="text-xs font-black uppercase tracking-wider text-foreground">
                          {lang === "ar"
                            ? "معاينة كارت المنتج الحي في الواجهة"
                            : "Live Storefront Card Preview"}
                        </h4>
                        <p className="text-[10px] text-muted-foreground">
                          {lang === "ar"
                            ? "طريقة ظهور المنتج للعملاء في قائمة الطعام"
                            : "Real customer presentation with current theme & language"}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        {/* Toggle Preview Lang */}
                        <button
                          type="button"
                          onClick={() => setPreviewLang(previewLang === "ar" ? "en" : "ar")}
                          className="tap rounded-xl border border-border bg-background px-3 py-1 text-xs font-bold"
                        >
                          <Globe className="inline-block size-3 me-1" />
                          {previewLang.toUpperCase()}
                        </button>

                        {/* Toggle Preview Theme */}
                        <button
                          type="button"
                          onClick={() =>
                            setPreviewTheme(previewTheme === "dark" ? "light" : "dark")
                          }
                          className="tap rounded-xl border border-border bg-background p-1.5 text-xs font-bold"
                          title="Toggle Preview Theme"
                        >
                          {previewTheme === "dark" ? (
                            <Sun className="size-3.5 text-amber-400" />
                          ) : (
                            <Moon className="size-3.5 text-blue-500" />
                          )}
                        </button>
                      </div>
                    </div>

                    {/* Preview Box Container with Theme Simulation */}
                    <div
                      className={cn(
                        "mx-auto max-w-sm rounded-3xl p-6 transition-colors shadow-inner",
                        previewTheme === "dark"
                          ? "bg-[#0c0d12] text-white dark"
                          : "bg-[#fbf8f5] text-[#1e120e] light",
                      )}
                      dir={previewLang === "ar" ? "rtl" : "ltr"}
                    >
                      {/* Authentic Storefront ItemCard Structure */}
                      <div className="glass-2 specular-glow group relative flex w-full flex-col justify-between overflow-hidden rounded-3xl border border-white/50 dark:border-white/15 bg-card/75 dark:bg-card/45 backdrop-blur-2xl shadow-[0_10px_30px_rgba(0,0,0,0.08),inset_0_1px_1.5px_rgba(255,255,255,0.7)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.45),inset_0_1px_1.5px_rgba(255,255,255,0.12)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_45px_rgba(232,89,42,0.18)] hover:border-accent/50 text-start select-none">
                        {/* Top: Image & Floating Elements */}
                        <div>
                          <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-muted/30 select-none">
                            {formData.images[0]?.url ? (
                              <img
                                src={formData.images[0].url}
                                alt={formData.name_en}
                                className={cn(
                                  "h-full w-full object-cover object-center transition-all duration-500 ease-out",
                                  !formData.is_available
                                    ? "grayscale contrast-75"
                                    : "group-hover:scale-108",
                                )}
                              />
                            ) : (
                              <div className="flex h-full w-full items-center justify-center bg-black/5 dark:bg-white/5">
                                <Utensils className="size-12 text-muted-foreground/30" />
                              </div>
                            )}

                            {/* Image Shadow Gradient */}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/15 to-transparent pointer-events-none opacity-85 group-hover:opacity-75 transition-opacity" />

                            {/* Floating Badges (Top-Start) */}
                            <div className="absolute top-3 flex flex-wrap items-center gap-1.5 start-3 z-10 pointer-events-none">
                              {/* Discount Percentage Pill */}
                              {formData.compare_at_price &&
                                formData.compare_at_price > formData.base_price && (
                                  <span className="flex items-center gap-0.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-2.5 py-1 text-[11px] font-black text-white shadow-[0_4px_14px_rgba(5,150,105,0.6)] border border-white/60 ring-1 ring-black/20 tracking-wider">
                                    <span>
                                      -
                                      {Math.round(
                                        ((formData.compare_at_price - formData.base_price) /
                                          formData.compare_at_price) *
                                          100,
                                      )}
                                      %
                                    </span>
                                  </span>
                                )}

                              {/* Badges Pill */}
                              {formData.badges && formData.badges.length > 0 && (
                                <span className="flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black shadow-lg border backdrop-blur-md ring-1 ring-black/20 tracking-wide bg-gradient-to-r from-amber-500 via-amber-600 to-orange-600 text-white border-amber-200/70 shadow-[0_4px_16px_rgba(245,158,11,0.65)]">
                                  <Flame className="size-3.5 fill-white text-white drop-shadow-xs" />
                                  <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">
                                    {formData.badges[0]}
                                  </span>
                                </span>
                              )}
                            </div>

                            {/* Wishlist Heart Toggle (Top-End) - Fully Interactive */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const nextState = !previewFavorite;
                                setPreviewFavorite(nextState);
                                if (nextState) {
                                  toast.success(
                                    previewLang === "ar"
                                      ? "تمت الإضافة للمفضلة ❤️"
                                      : "Added to favorites ❤️",
                                  );
                                } else {
                                  toast.info(
                                    previewLang === "ar"
                                      ? "تمت الإزالة من المفضلة"
                                      : "Removed from favorites",
                                  );
                                }
                              }}
                              aria-label="Toggle Wishlist"
                              className="glass-2 specular-glow absolute top-3 end-3 z-10 flex size-9 items-center justify-center rounded-full border border-white/60 dark:border-white/20 bg-background/60 dark:bg-card/60 shadow-md backdrop-blur-xl transition-all duration-200 hover:scale-115 active:scale-90 cursor-pointer"
                            >
                              <motion.div
                                animate={{ scale: previewFavorite ? [1, 1.35, 1] : 1 }}
                                transition={{ duration: 0.25 }}
                              >
                                <Heart
                                  className={cn(
                                    "size-4 transition-colors",
                                    previewFavorite
                                      ? "fill-destructive text-destructive"
                                      : "text-foreground/80 hover:text-destructive",
                                  )}
                                />
                              </motion.div>
                            </button>

                            {/* Quick View Eye Button (Bottom-End) - Interactive */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                toast.info(
                                  previewLang === "ar"
                                    ? "معاينة تفاصيل المنتج سريعة"
                                    : "Quick View Modal Preview",
                                );
                              }}
                              title="Quick View"
                              className="glass-2 specular-glow absolute bottom-3 end-3 z-10 flex size-8.5 items-center justify-center rounded-full border border-white/50 dark:border-white/20 bg-background/65 dark:bg-card/65 shadow-md backdrop-blur-xl transition-all duration-200 hover:scale-115 active:scale-95 cursor-pointer opacity-90 group-hover:opacity-100"
                            >
                              <Eye className="size-4 text-foreground/90" />
                            </button>

                            {/* Sold Out / Unavailable Overlay */}
                            {!formData.is_available && (
                              <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/65 backdrop-blur-xs">
                                <span className="glass-3 rounded-full border border-white/30 bg-destructive/85 px-4 py-1.5 text-xs font-black uppercase tracking-wider text-white shadow-xl">
                                  {previewLang === "ar"
                                    ? "غير متاح حالياً"
                                    : "Currently Unavailable"}
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Card Content Details */}
                          <div className="p-4 space-y-2">
                            {/* Micro-Details Pill Bar */}
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-muted-foreground">
                              {/* Rating */}
                              <span className="flex items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-amber-700 dark:text-amber-400">
                                <Star className="size-3 fill-amber-500 text-amber-500" />
                                <span className="font-black">
                                  {(formData.initial_rating || 4.9).toFixed(1)}
                                </span>
                                <span className="text-[10px] text-muted-foreground/80">
                                  ({formData.initial_rating_count || 48})
                                </span>
                              </span>

                              {/* Prep Time */}
                              <span className="flex items-center gap-1">
                                <Clock className="size-3 text-accent" />
                                <span>
                                  {formData.prep_time_min || 15}{" "}
                                  {previewLang === "ar" ? "د" : "min"}
                                </span>
                              </span>

                              {/* Calories / Nutrition */}
                              {formData.kcal ? (
                                <span className="flex items-center gap-1">
                                  <span>•</span>
                                  <span>
                                    {formData.kcal} {previewLang === "ar" ? "سعرة" : "kcal"}
                                  </span>
                                </span>
                              ) : null}

                              {/* Spice Level */}
                              {formData.spice_level > 0 && (
                                <span className="flex items-center gap-0.5 text-xs">
                                  <span>•</span>
                                  <span>{"🌶️".repeat(formData.spice_level)}</span>
                                </span>
                              )}
                            </div>

                            {/* Dish Title */}
                            <h3 className="text-base font-black tracking-tight text-foreground transition-colors group-hover:text-accent line-clamp-1 leading-snug">
                              {previewLang === "ar"
                                ? formData.name_ar || "اسم المنتج باللغة العربية"
                                : formData.name_en || "Product Name in English"}
                            </h3>

                            {/* Dish Description */}
                            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground min-h-[2.5rem]">
                              {previewLang === "ar"
                                ? formData.description_ar ||
                                  "وصف المنتج الطازج وتفاصيل النكهات الغنية والمكونات المحضرة يومياً..."
                                : formData.description_en ||
                                  "Delicious ingredients crafted to perfection with aromatic seasonings..."}
                            </p>

                            {/* Dietary Tags Chips */}
                            {formData.dietary_tags && formData.dietary_tags.length > 0 && (
                              <div className="flex flex-wrap gap-1 pt-0.5">
                                {formData.dietary_tags.slice(0, 3).map((tag) => (
                                  <span
                                    key={tag}
                                    className="rounded-md border border-border/60 bg-muted/20 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground"
                                  >
                                    {tag}
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Bottom Section: Price & Interactive Stepper / Add Action */}
                        <div className="px-3.5 pb-3.5 sm:px-4 sm:pb-4 pt-1 mt-auto">
                          <div className="flex items-center justify-between gap-2 border-t border-border/50 pt-2.5">
                            {/* Price Container */}
                            <div className="flex flex-col min-w-0 shrink">
                              <span className="text-[10px] font-black uppercase tracking-wider text-muted-foreground truncate">
                                {previewLang === "ar" ? "السعر" : "Price"}
                              </span>
                              <div className="flex items-baseline gap-1 mt-0.5 flex-wrap">
                                <span className="num text-base sm:text-lg font-black text-accent tracking-tight whitespace-nowrap">
                                  {formData.base_price || 0} {previewLang === "ar" ? "ج.م" : "EGP"}
                                </span>
                                {formData.compare_at_price &&
                                  formData.compare_at_price > formData.base_price && (
                                    <span className="num text-[11px] text-muted-foreground line-through whitespace-nowrap">
                                      {formData.compare_at_price}{" "}
                                      {previewLang === "ar" ? "ج.م" : "EGP"}
                                    </span>
                                  )}
                              </div>
                            </div>

                            {/* Fast Action CTA - Fully Interactive Preview Buttons */}
                            {formData.is_available ? (
                              formData.option_groups && formData.option_groups.length > 0 ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toast.info(
                                      previewLang === "ar"
                                        ? "فتح خيارات تخصيص المنتج"
                                        : "Opening customization drawer",
                                    );
                                  }}
                                  className="tap flex shrink-0 items-center gap-1.5 rounded-full border border-accent/35 bg-accent/15 px-3 py-1.5 text-xs font-black text-accent hover:bg-accent hover:text-accent-foreground dark:bg-accent/20 dark:hover:bg-accent transition-all duration-200 active:scale-95 shadow-xs cursor-pointer whitespace-nowrap"
                                >
                                  <SlidersHorizontal className="size-3.5 shrink-0" />
                                  <span>{previewLang === "ar" ? "تخصيص" : "Customize"}</span>
                                </button>
                              ) : previewCartQty > 0 ? (
                                <div
                                  onClick={(e) => e.stopPropagation()}
                                  className="flex shrink-0 items-center gap-1 rounded-full border border-accent/40 bg-accent/15 px-1 py-0.5 shadow-sm backdrop-blur-md"
                                >
                                  <button
                                    type="button"
                                    aria-label="Decrease"
                                    onClick={() =>
                                      setPreviewCartQty((prev) => Math.max(0, prev - 1))
                                    }
                                    className="tap flex size-7 items-center justify-center rounded-full hover:bg-accent/25 text-accent transition-colors active:scale-90 cursor-pointer"
                                  >
                                    <Minus className="size-3.5" />
                                  </button>
                                  <span className="num w-6 text-center text-xs font-black text-foreground">
                                    {previewCartQty}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label="Increase"
                                    onClick={() => setPreviewCartQty((prev) => prev + 1)}
                                    className="tap flex size-7 items-center justify-center rounded-full hover:bg-accent/25 text-accent transition-colors active:scale-90 cursor-pointer"
                                  >
                                    <Plus className="size-3.5" />
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setPreviewCartQty(1);
                                    toast.success(
                                      previewLang === "ar"
                                        ? "تمت إضافة الوجبة للسلة! 🛒"
                                        : "Added dish to cart! 🛒",
                                    );
                                  }}
                                  className="tap flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-xs font-black text-accent-foreground shadow-md hover:scale-105 hover:shadow-[0_4px_16px_rgba(232,89,42,0.35)] active:scale-95 transition-all duration-200 cursor-pointer whitespace-nowrap"
                                >
                                  <Plus className="size-3.5 shrink-0" />
                                  <span>{previewLang === "ar" ? "أضف للطلب" : "Add"}</span>
                                </button>
                              )
                            ) : (
                              <span className="text-xs font-bold text-muted-foreground whitespace-nowrap">
                                {previewLang === "ar" ? "غير متوفر" : "Unavailable"}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Wizard Footer Controls */}
        <div className="flex h-20 items-center justify-between border-t border-border/60 bg-background/60 px-6 backdrop-blur-md">
          <button
            type="button"
            disabled={currentStep === 1}
            onClick={() => setCurrentStep((prev) => Math.max(1, prev - 1))}
            className="tap flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-bold text-foreground disabled:opacity-30"
          >
            {dir === "rtl" ? <ArrowRight className="size-4" /> : <ArrowLeft className="size-4" />}
            {lang === "ar" ? "السابق" : "Previous"}
          </button>

          <div className="flex items-center gap-3">
            {currentStep < 9 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((prev) => Math.min(9, prev + 1))}
                className="tap flex items-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-xs font-black text-accent-foreground shadow-md"
              >
                {lang === "ar" ? "التالي" : "Next"}
                {dir === "rtl" ? (
                  <ArrowLeft className="size-4" />
                ) : (
                  <ArrowRight className="size-4" />
                )}
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={saving || !validationSummary.isValid}
                  onClick={() => handleSave(false)}
                  className="tap flex items-center gap-2 rounded-xl border border-border bg-background px-4 py-2.5 text-xs font-bold text-foreground hover:bg-background/80 disabled:opacity-50"
                >
                  <Save className="size-4" />
                  {lang === "ar" ? "حفظ كمسودة" : "Save as Draft"}
                </button>

                <button
                  type="button"
                  disabled={saving || !validationSummary.isValid}
                  onClick={() => handleSave(true)}
                  className="tap flex items-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-xs font-black text-accent-foreground shadow-lg disabled:opacity-50"
                >
                  <Sparkles className="size-4" />
                  {saving ? "Publishing…" : lang === "ar" ? "نشر المنتج فوراً" : "Publish Product"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
