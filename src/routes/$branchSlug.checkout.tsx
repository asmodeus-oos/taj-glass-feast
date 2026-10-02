import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  Banknote,
  Bike,
  Calendar,
  Check,
  CreditCard,
  Lock,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Store,
  User,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { CustomerAuthDialog } from "@/components/CustomerAuthDialog";
import { ManualPaymentCard } from "@/components/ManualPaymentCard";
import { useI18n } from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { useCart, type OrderType } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { branchQuery } from "@/lib/menu";
import { getDeliveryZones, getPaymentSettings, placeOrder } from "@/lib/orders.functions";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/$branchSlug/checkout")({
  head: ({ params }) => {
    const isRasElBar = params.branchSlug === "ras-el-bar";
    const branchName = isRasElBar ? "Ras El Bar" : "New Damietta";
    const branchNameAr = isRasElBar ? "رأس البر" : "دمياط الجديدة";
    const title = `Checkout — Taj Mahal ${branchName} | إتمام الطلب — مطعم تاج محل ${branchNameAr}`;
    const description = `Enter your delivery address and contact information to place your order with Taj Mahal ${branchName}. Fast delivery across Damietta.`;

    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        {
          property: "og:url",
          content: `https://taj-glass-feast.lovable.app/${params.branchSlug}/checkout`,
        },
        { name: "twitter:card", content: "summary" },
        { name: "robots", content: "noindex" },
      ],
    };
  },
  component: CheckoutPage,
});

const DEFAULT_AREAS = [
  { name_ar: "الحي الأول", name_en: "District 1", delivery_fee: 2000 },
  { name_ar: "الحي الثاني", name_en: "District 2", delivery_fee: 2000 },
  { name_ar: "الحي الثالث", name_en: "District 3", delivery_fee: 2500 },
  { name_ar: "الحي الرابع", name_en: "District 4", delivery_fee: 2500 },
  { name_ar: "الحي الخامس", name_en: "District 5", delivery_fee: 3000 },
  { name_ar: "الحي السادس", name_en: "District 6", delivery_fee: 3000 },
  { name_ar: "المنطقة المركزية", name_en: "Central Area", delivery_fee: 2000 },
  { name_ar: "منطقة الشاليهات", name_en: "Chalets Area", delivery_fee: 3500 },
  { name_ar: "الجامعة", name_en: "University Area", delivery_fee: 2500 },
];

const TYPES: { type: OrderType; icon: typeof Bike }[] = [
  { type: "delivery", icon: Bike },
  { type: "pickup", icon: ShoppingBag },
  { type: "dinein", icon: Store },
];

interface SavedAddress {
  name: string;
  phone: string;
  area: string;
  address: string;
}

function CheckoutPage() {
  const { branchSlug } = Route.useParams();
  const { t, pick, lang } = useI18n();
  const cart = useCart();
  const navigate = useNavigate();

  const submitOrderFn = useServerFn(placeOrder);
  const fetchZonesFn = useServerFn(getDeliveryZones);
  const fetchSettingsFn = useServerFn(getPaymentSettings);

  const branch = useQuery(branchQuery(branchSlug));
  const zonesQuery = useQuery({
    queryKey: ["delivery-zones", branchSlug],
    queryFn: () => fetchZonesFn({ data: { branchSlug } }),
  });
  const settingsQuery = useQuery({
    queryKey: ["payment-settings"],
    queryFn: () => fetchSettingsFn(),
  });

  // Idempotency key per checkout session
  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : Math.random().toString(36),
  );

  // Saved addresses from localStorage
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [saveThisAddress, setSaveThisAddress] = useState(true);

  // Form Fields
  const [form, setForm] = useState({
    name: "",
    phone: "",
    area: "",
    address: "",
    notes: "",
    honeypot: "",
  });

  // Scheduled order timing
  const [scheduleType, setScheduleType] = useState<"asap" | "later">("asap");
  const [scheduledSlot, setScheduledSlot] = useState("14:00 - 15:00");

  // Payment method selection
  const [paymentMethod, setPaymentMethod] = useState<
    "cod" | "vodafone_cash" | "instapay" | "orange_cash" | "etisalat_cash" | "we_pay" | "card"
  >("cod");

  // Manual payment extra inputs
  const [senderWallet, setSenderWallet] = useState("");
  const [paymentReference, setPaymentReference] = useState("");
  const [receiptUrl, setReceiptUrl] = useState<string | null>(null);

  const [errors, setErrors] = useState<
    Partial<Record<"name" | "phone" | "area" | "address", string>>
  >({});
  const [submitting, setSubmitting] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [customerAuthOpen, setCustomerAuthOpen] = useState(false);

  // Sync Supabase user & load profile/saved addresses
  useEffect(() => {
    const syncUser = async () => {
      const { data } = await supabase.auth.getUser();
      const u = data?.user || null;
      setCurrentUser(u);
      if (u) {
        try {
          const { data: profile } = await (supabase as any)
            .from("profiles")
            .select("full_name, phone, addresses")
            .eq("user_id", u.id)
            .maybeSingle();

          if (profile) {
            setForm((f) => ({
              ...f,
              name: profile.full_name || u.user_metadata?.["full_name"] || f.name,
              phone: profile.phone || u.user_metadata?.["phone"] || f.phone,
            }));
            if (Array.isArray(profile.addresses) && profile.addresses.length > 0) {
              setSavedAddresses((prev) => [...profile.addresses, ...prev]);
            }
          }
        } catch {
          // Ignore profile fetch failure
        }
      }
    };

    syncUser();

    const { data: authSub } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user || null;
      setCurrentUser(u);
      if (u) {
        (supabase as any)
          .from("profiles")
          .select("full_name, phone, addresses")
          .eq("user_id", u.id)
          .maybeSingle()
          .then(({ data: profile }: any) => {
            if (profile) {
              setForm((f) => ({
                ...f,
                name: profile.full_name || u.user_metadata?.["full_name"] || f.name,
                phone: profile.phone || u.user_metadata?.["phone"] || f.phone,
              }));
              if (Array.isArray(profile.addresses) && profile.addresses.length > 0) {
                setSavedAddresses((prev) => [...profile.addresses, ...prev]);
              }
            }
          })
          .catch(() => {});
      }
    });

    return () => {
      authSub.subscription.unsubscribe();
    };
  }, []);

  // Load saved addresses on mount
  useEffect(() => {
    try {
      const raw = localStorage.getItem("taj_saved_addresses");
      if (raw) {
        const parsed: SavedAddress[] = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSavedAddresses(parsed);
          // Autofill first saved address
          const first = parsed[0];
          if (first) {
            setForm((f) => ({
              ...f,
              name: first.name || f.name,
              phone: first.phone || f.phone,
              area: first.area || f.area,
              address: first.address || f.address,
            }));
          }
        }
      }
    } catch {
      // Ignore
    }
  }, []);

  const isDelivery = cart.orderType === "delivery";
  const zones = zonesQuery.data && zonesQuery.data.length > 0 ? zonesQuery.data : DEFAULT_AREAS;

  // Selected Zone Delivery Fee
  const activeZone = useMemo(() => {
    if (!form.area) return null;
    return zones.find((z: any) => z.name_en === form.area || z.name_ar === form.area);
  }, [form.area, zones]);

  const zoneFee = useMemo(() => {
    if (!isDelivery) return 0;
    if (cart.isFreeDelivery) return 0;
    return (activeZone as any)?.delivery_fee ?? cart.deliveryFee;
  }, [isDelivery, cart.isFreeDelivery, activeZone, cart.deliveryFee]);

  const dynamicTotal = useMemo(() => {
    return Math.max(0, cart.subtotal - cart.discount) + zoneFee;
  }, [cart.subtotal, cart.discount, zoneFee]);

  if (cart.lines.length === 0) {
    return (
      <main
        id="main-content"
        className="mx-auto flex max-w-md flex-col items-center gap-4 px-4 py-24 text-center"
      >
        <div className="glass flex size-20 items-center justify-center rounded-full">
          <ShoppingBag className="size-8 text-accent" />
        </div>
        <h1 className="text-2xl font-black">{t("emptyCartTitle")}</h1>
        <p className="text-muted-foreground">{t("emptyCartBody")}</p>
        <Link
          to="/$branchSlug"
          params={{ branchSlug }}
          className="tap mt-2 flex items-center rounded-full bg-accent px-6 py-3 font-extrabold text-accent-foreground shadow-md transition-all hover:scale-105"
        >
          {t("browseMenu")}
        </Link>
      </main>
    );
  }

  const setField =
    (k: keyof typeof form) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setForm((f) => ({ ...f, [k]: e.target.value }));
      if (errors[k as keyof typeof errors]) {
        setErrors((prev) => ({ ...prev, [k]: undefined }));
      }
    };

  const selectSavedAddress = (addr: SavedAddress) => {
    setForm((f) => ({
      ...f,
      name: addr.name,
      phone: addr.phone,
      area: addr.area,
      address: addr.address,
    }));
    setErrors({});
    toast.success(lang === "ar" ? "تم تطبيق العنوان المحفوظ" : "Saved address applied");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = form.phone.trim().replace(/[\s-]/g, "");
    const isEgyptianPhone = /^(?:\+?20|0)?1[0125][0-9]{8}$/.test(cleanPhone);
    const isGeneralPhone = /^\+?[0-9]{9,15}$/.test(cleanPhone);

    const errs: Partial<Record<"name" | "phone" | "area" | "address", string>> = {};
    if (form.name.trim().length < 2) errs.name = t("errName");
    if (!isEgyptianPhone && !isGeneralPhone) errs.phone = t("errPhone");
    if (isDelivery && !form.area) errs.area = t("errArea");
    if (isDelivery && form.address.trim().length < 5) errs.address = t("errAddress");

    setErrors(errs);
    if (Object.keys(errs).length > 0) {
      toast.error(
        lang === "ar" ? "يرجى استكمال البيانات المطلوبة" : "Please complete required fields",
      );
      return;
    }

    // If manual wallet payment selected without receipt, warn customer
    if (
      ["vodafone_cash", "instapay", "orange_cash", "etisalat_cash", "we_pay"].includes(
        paymentMethod,
      )
    ) {
      if (!senderWallet.trim()) {
        toast.error(
          lang === "ar"
            ? "يرجى إدخال رقم المحفظة المحول منها"
            : "Please enter your sender wallet number",
        );
        return;
      }
    }

    setSubmitting(true);
    try {
      const scheduledTimeValue = scheduleType === "later" ? `Scheduled: ${scheduledSlot}` : "asap";

      const res = await submitOrderFn({
        data: {
          branchSlug,
          userId: currentUser?.id || undefined,
          orderType: cart.orderType,
          name: form.name,
          phone: form.phone,
          area: form.area,
          address: form.address,
          notes: form.notes,
          promo: cart.promo,
          paymentMethod,
          scheduledTime: scheduledTimeValue,
          senderWallet: senderWallet || undefined,
          paymentReference: paymentReference || undefined,
          receiptUrl: receiptUrl || undefined,
          idempotencyKey,
          honeypot: form.honeypot,
          lines: cart.lines.map((l) => ({
            itemId: l.itemId,
            variantId: l.variantId,
            optionIds: l.optionIds,
            quantity: l.quantity,
            notes: l.notes,
          })),
        },
      });

      // Save address if user opted in
      if (saveThisAddress && isDelivery) {
        try {
          const newSaved: SavedAddress = {
            name: form.name,
            phone: form.phone,
            area: form.area,
            address: form.address,
          };
          const filtered = savedAddresses.filter((a) => a.address !== form.address);
          const updated = [newSaved, ...filtered].slice(0, 3);
          localStorage.setItem("taj_saved_addresses", JSON.stringify(updated));
        } catch {
          // Ignore
        }
      }

      if (typeof window !== "undefined" && res.accessToken) {
        localStorage.setItem(`taj_order_${res.id}`, res.accessToken);
      }

      cart.clear();
      cart.clearPromo();

      toast.success(lang === "ar" ? "تم تسجيل طلبك بنجاح!" : "Order placed successfully!");
      navigate({
        to: "/$branchSlug/order/$orderId",
        params: { branchSlug, orderId: res.id },
      });
    } catch (err: any) {
      console.error("[Checkout Error]", err);
      toast.error(t("orderFailed"));
      setSubmitting(false);
    }
  };

  const paymentConfig = settingsQuery.data?.paymentMethods || {
    cod: true,
    vodafone_cash: true,
    instapay: true,
    orange_cash: true,
    etisalat_cash: true,
    we_pay: true,
    card: true,
    fawry: false,
  };

  const vodafoneNumber = settingsQuery.data?.vodafoneCashNumber || "01023456789";
  const instapayHandle = settingsQuery.data?.instapayHandle || "tajmahal@instapay";

  const inputClass =
    "w-full rounded-2xl border border-border bg-background/60 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/30";

  return (
    <main id="main-content" className="mx-auto max-w-5xl p-4 sm:p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black">{t("checkoutTitle")}</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            {branch.data ? pick(branch.data, "name") : "Taj Mahal"} · New Damietta
          </p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start"
        noValidate
      >
        <div className="space-y-5">
          {/* Order Type Selector */}
          <section className="glass-card rounded-3xl p-5 shadow-sm">
            <h2 className="mb-3 text-sm font-extrabold text-foreground">{t("howToReceive")}</h2>
            <div className="grid grid-cols-3 gap-2.5">
              {TYPES.map(({ type, icon: Icon }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => cart.setOrderType(type)}
                  aria-pressed={cart.orderType === type}
                  className={cn(
                    "tap flex flex-col items-center justify-center gap-1.5 rounded-2xl border p-3.5 text-xs font-bold transition-all",
                    cart.orderType === type
                      ? "border-accent bg-accent text-accent-foreground shadow-md scale-[1.02]"
                      : "border-border/80 bg-background/50 text-muted-foreground hover:border-accent/40",
                  )}
                >
                  <Icon className="size-5" />
                  {t(type)}
                </button>
              ))}
            </div>
          </section>

          {/* Delivery Scheduling Slot */}
          <section className="glass-card rounded-3xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <Calendar className="size-4 text-accent" />
              <h2 className="text-sm font-extrabold text-foreground">
                {lang === "ar" ? "موعد استلام الطلب" : "Delivery Timing"}
              </h2>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setScheduleType("asap")}
                className={cn(
                  "tap rounded-2xl border p-3 text-center text-xs font-bold transition-all",
                  scheduleType === "asap"
                    ? "border-accent bg-accent/15 text-accent ring-1 ring-accent"
                    : "border-border/80 bg-background/50 text-muted-foreground hover:bg-background/80",
                )}
              >
                {lang === "ar" ? "في أقرب وقت (30 - 45 دقيقة)" : "ASAP (30–45 min)"}
              </button>
              <button
                type="button"
                onClick={() => setScheduleType("later")}
                className={cn(
                  "tap rounded-2xl border p-3 text-center text-xs font-bold transition-all",
                  scheduleType === "later"
                    ? "border-accent bg-accent/15 text-accent ring-1 ring-accent"
                    : "border-border/80 bg-background/50 text-muted-foreground hover:bg-background/80",
                )}
              >
                {lang === "ar" ? "جدولة الطلب لاحقاً اليوم" : "Schedule for later today"}
              </button>
            </div>

            {scheduleType === "later" && (
              <div className="mt-3">
                <label className="block text-xs font-bold mb-1 text-muted-foreground">
                  {lang === "ar" ? "اختر الفترة الزمنية" : "Select time slot"}
                </label>
                <select
                  value={scheduledSlot}
                  onChange={(e) => setScheduledSlot(e.target.value)}
                  className={inputClass}
                >
                  <option value="13:00 - 14:00">1:00 PM - 2:00 PM</option>
                  <option value="14:00 - 15:00">2:00 PM - 3:00 PM</option>
                  <option value="15:00 - 16:00">3:00 PM - 4:00 PM</option>
                  <option value="16:00 - 17:00">4:00 PM - 5:00 PM</option>
                  <option value="17:00 - 18:00">5:00 PM - 6:00 PM</option>
                  <option value="18:00 - 19:00">6:00 PM - 7:00 PM</option>
                  <option value="19:00 - 20:00">7:00 PM - 8:00 PM</option>
                  <option value="20:00 - 21:00">8:00 PM - 9:00 PM</option>
                  <option value="21:00 - 22:00">9:00 PM - 10:00 PM</option>
                  <option value="22:00 - 23:00">10:00 PM - 11:00 PM</option>
                </select>
              </div>
            )}
          </section>

          {/* Customer Details & Saved Addresses */}
          <section className="glass-card space-y-4 rounded-3xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-foreground">{t("yourDetails")}</h2>
              {savedAddresses.length > 0 && (
                <span className="text-[11px] font-bold text-accent">
                  {lang === "ar" ? "عناوينك المحفوظة" : "Saved Addresses"}
                </span>
              )}
            </div>

            {/* Customer Account Status / Login Banner */}
            {currentUser ? (
              <div className="flex items-center justify-between rounded-2xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs text-emerald-700 dark:text-emerald-300">
                <div className="flex items-center gap-2">
                  <Check className="size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span className="font-bold">
                    {lang === "ar"
                      ? `تم ربط الطلب بحسابك: ${currentUser.email}`
                      : `Order linked to your account: ${currentUser.email}`}
                  </span>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-2xl border border-accent/30 bg-accent/10 px-3.5 py-2.5 text-xs text-foreground">
                <div className="flex items-center gap-2">
                  <User className="size-4 shrink-0 text-accent" />
                  <span className="font-bold">
                    {lang === "ar"
                      ? "لديك حساب في مطعم تاج محل؟"
                      : "Already have a Taj Mahal account?"}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setCustomerAuthOpen(true)}
                  className="tap rounded-xl bg-accent px-3 py-1 font-black text-accent-foreground text-[11px] hover:bg-accent/90 shadow-xs"
                >
                  {lang === "ar" ? "تسجيل الدخول" : "Sign In"}
                </button>
              </div>
            )}

            {/* Quick Saved Address Pills */}
            {savedAddresses.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-1">
                {savedAddresses.map((addr, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => selectSavedAddress(addr)}
                    className="tap inline-flex items-center gap-1.5 rounded-full border border-border bg-background/80 px-3 py-1 text-xs font-semibold text-foreground hover:border-accent hover:bg-accent/10 transition-all"
                  >
                    <MapPin className="size-3 text-accent" />
                    <span>
                      {addr.name} ({addr.area || "دمياط"})
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Hidden Bot Honeypot */}
            <div className="hidden" aria-hidden="true">
              <input
                type="text"
                name="user_web_site"
                tabIndex={-1}
                autoComplete="off"
                value={form.honeypot}
                onChange={setField("honeypot")}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label={t("fullName")} error={errors.name} id="name">
                <input
                  id="name"
                  autoComplete="name"
                  placeholder={lang === "ar" ? "محمد أحمد" : "Mohamed Ahmed"}
                  value={form.name}
                  onChange={setField("name")}
                  className={inputClass}
                />
              </Field>

              <Field label={t("phone")} error={errors.phone} id="phone">
                <div className="relative">
                  <input
                    id="phone"
                    type="tel"
                    dir="ltr"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="01012345678"
                    value={form.phone}
                    onChange={setField("phone")}
                    className={cn(inputClass, "num text-start ps-10")}
                  />
                  <Phone className="absolute top-1/2 -translate-y-1/2 start-3.5 size-4 text-muted-foreground pointer-events-none" />
                </div>
              </Field>
            </div>

            {isDelivery && (
              <>
                <Field label={t("area")} error={errors.area} id="area">
                  <select
                    id="area"
                    value={form.area}
                    onChange={setField("area")}
                    className={inputClass}
                  >
                    <option value="">{t("chooseArea")}</option>
                    {zones.map((z: any) => {
                      const label = lang === "ar" ? z.name_ar : z.name_en;
                      const feeText = cart.isFreeDelivery
                        ? lang === "ar"
                          ? "(توصيل مجاني)"
                          : "(Free Delivery)"
                        : `(+${formatPrice(z.delivery_fee, lang)})`;
                      return (
                        <option key={z.name_en} value={z.name_en}>
                          {label} {feeText}
                        </option>
                      );
                    })}
                  </select>
                </Field>

                <Field label={t("address")} error={errors.address} id="address">
                  <textarea
                    id="address"
                    rows={2}
                    autoComplete="street-address"
                    placeholder={t("addressPlaceholder")}
                    value={form.address}
                    onChange={setField("address")}
                    className={inputClass}
                  />
                </Field>

                {/* Save Address Checkbox */}
                <label className="flex items-center gap-2 text-xs font-semibold text-muted-foreground cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={saveThisAddress}
                    onChange={(e) => setSaveThisAddress(e.target.checked)}
                    className="size-4 rounded-md accent-accent"
                  />
                  <span>
                    {lang === "ar"
                      ? "حفظ هذا العنوان لطلباتي القادمة"
                      : "Save this address for future orders"}
                  </span>
                </label>
              </>
            )}

            <Field label={t("orderNotes")} id="notes">
              <textarea
                id="notes"
                rows={2}
                placeholder={t("orderNotesPlaceholder")}
                value={form.notes}
                onChange={setField("notes")}
                className={inputClass}
              />
            </Field>
          </section>

          {/* Egyptian Payment Methods */}
          <section className="glass-card space-y-4 rounded-3xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-extrabold text-foreground">
                {lang === "ar" ? "طريقة الدفع" : "Payment Method"}
              </h2>
              <span className="flex items-center gap-1 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                <ShieldCheck className="size-3.5" />
                {lang === "ar" ? "دفع آمن 100%" : "100% Secure"}
              </span>
            </div>

            {/* Payment Method Option Tiles */}
            <div className="grid gap-2.5 sm:grid-cols-2">
              {/* COD */}
              {paymentConfig.cod && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("cod")}
                  className={cn(
                    "tap flex items-center gap-3 rounded-2xl border p-3.5 text-start transition-all",
                    paymentMethod === "cod"
                      ? "border-accent bg-accent/15 ring-1 ring-accent"
                      : "border-border/80 bg-background/50 hover:bg-background/80",
                  )}
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent/20 text-accent">
                    <Banknote className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-foreground">{t("paymentCash")}</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {lang === "ar" ? "الدفع عند الاستلام كاش" : "Pay with cash at your doorstep"}
                    </p>
                  </div>
                </button>
              )}

              {/* Vodafone Cash */}
              {paymentConfig.vodafone_cash && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("vodafone_cash")}
                  className={cn(
                    "tap flex items-center gap-3 rounded-2xl border p-3.5 text-start transition-all",
                    paymentMethod === "vodafone_cash"
                      ? "border-rose-500 bg-rose-500/15 ring-1 ring-rose-500"
                      : "border-border/80 bg-background/50 hover:bg-background/80",
                  )}
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-rose-500/20 text-rose-500 font-black text-sm">
                    VF
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-foreground">
                      فودافون كاش (Vodafone Cash)
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {lang === "ar"
                        ? "تحويل فوري + رفع إشعار"
                        : "Direct wallet transfer + receipt"}
                    </p>
                  </div>
                </button>
              )}

              {/* InstaPay */}
              {paymentConfig.instapay && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("instapay")}
                  className={cn(
                    "tap flex items-center gap-3 rounded-2xl border p-3.5 text-start transition-all",
                    paymentMethod === "instapay"
                      ? "border-purple-500 bg-purple-500/15 ring-1 ring-purple-500"
                      : "border-border/80 bg-background/50 hover:bg-background/80",
                  )}
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-purple-500/20 text-purple-500 font-black text-sm">
                    IP
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-foreground">إنستاباي (InstaPay)</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {lang === "ar" ? "تحويل بنكي / محفظة لحظي" : "Instant payment address (IPA)"}
                    </p>
                  </div>
                </button>
              )}

              {/* Online Cards (Paymob) */}
              {paymentConfig.card && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("card")}
                  className={cn(
                    "tap flex items-center gap-3 rounded-2xl border p-3.5 text-start transition-all",
                    paymentMethod === "card"
                      ? "border-blue-500 bg-blue-500/15 ring-1 ring-blue-500"
                      : "border-border/80 bg-background/50 hover:bg-background/80",
                  )}
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/20 text-blue-500">
                    <CreditCard className="size-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-foreground">
                      {lang === "ar"
                        ? "بطاقة بنكية (فيزا / ماستركارد / ميزة)"
                        : "Card / Meeza (Paymob)"}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {lang === "ar" ? "دفع إلكتروني فوري ومشفر" : "Online 3D-Secure checkout"}
                    </p>
                  </div>
                </button>
              )}

              {/* Orange Cash */}
              {paymentConfig.orange_cash && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("orange_cash")}
                  className={cn(
                    "tap flex items-center gap-3 rounded-2xl border p-3.5 text-start transition-all",
                    paymentMethod === "orange_cash"
                      ? "border-orange-500 bg-orange-500/15 ring-1 ring-orange-500"
                      : "border-border/80 bg-background/50 hover:bg-background/80",
                  )}
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-orange-500/20 text-orange-500 font-black text-sm">
                    OC
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-foreground">
                      أورانج كاش (Orange Cash)
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {lang === "ar" ? "تحويل يدوي لمحفظة أورانج" : "Manual wallet transfer"}
                    </p>
                  </div>
                </button>
              )}

              {/* Etisalat Cash */}
              {paymentConfig.etisalat_cash && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("etisalat_cash")}
                  className={cn(
                    "tap flex items-center gap-3 rounded-2xl border p-3.5 text-start transition-all",
                    paymentMethod === "etisalat_cash"
                      ? "border-emerald-500 bg-emerald-500/15 ring-1 ring-emerald-500"
                      : "border-border/80 bg-background/50 hover:bg-background/80",
                  )}
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-500 font-black text-sm">
                    EC
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-foreground">
                      اتصالات كاش (Etisalat Cash)
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {lang === "ar" ? "تحويل لمحفظة اتصالات" : "Manual wallet transfer"}
                    </p>
                  </div>
                </button>
              )}

              {/* WE Pay */}
              {paymentConfig.we_pay && (
                <button
                  type="button"
                  onClick={() => setPaymentMethod("we_pay")}
                  className={cn(
                    "tap flex items-center gap-3 rounded-2xl border p-3.5 text-start transition-all",
                    paymentMethod === "we_pay"
                      ? "border-indigo-500 bg-indigo-500/15 ring-1 ring-indigo-500"
                      : "border-border/80 bg-background/50 hover:bg-background/80",
                  )}
                >
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-500 font-black text-sm">
                    WE
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold text-foreground">وي باي (WE Pay)</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {lang === "ar" ? "تحويل لمحفظة وي باي" : "Manual wallet transfer"}
                    </p>
                  </div>
                </button>
              )}
            </div>

            {/* Dynamic Manual Payment Form Component */}
            {paymentMethod === "vodafone_cash" && (
              <ManualPaymentCard
                method="vodafone_cash"
                title="Vodafone Cash"
                targetIdentifier={vodafoneNumber}
                identifierLabel={
                  lang === "ar"
                    ? "رقم فودافون كاش الخاص بالمطعم"
                    : "Restaurant Vodafone Cash Number"
                }
                amount={dynamicTotal}
                senderWallet={senderWallet}
                setSenderWallet={setSenderWallet}
                reference={paymentReference}
                setReference={setPaymentReference}
                receiptUrl={receiptUrl}
                onReceiptUploaded={setReceiptUrl}
              />
            )}

            {paymentMethod === "instapay" && (
              <ManualPaymentCard
                method="instapay"
                title="InstaPay"
                targetIdentifier={instapayHandle}
                identifierLabel={
                  lang === "ar"
                    ? "عنوان الدفع اللحظي (IPA / Handle)"
                    : "InstaPay Payment Address / Handle"
                }
                amount={dynamicTotal}
                senderWallet={senderWallet}
                setSenderWallet={setSenderWallet}
                reference={paymentReference}
                setReference={setPaymentReference}
                receiptUrl={receiptUrl}
                onReceiptUploaded={setReceiptUrl}
              />
            )}

            {paymentMethod === "orange_cash" && (
              <ManualPaymentCard
                method="orange_cash"
                title="Orange Cash"
                targetIdentifier={vodafoneNumber}
                identifierLabel={
                  lang === "ar" ? "رقم محفظة أورانج كاش" : "Restaurant Orange Cash Number"
                }
                amount={dynamicTotal}
                senderWallet={senderWallet}
                setSenderWallet={setSenderWallet}
                reference={paymentReference}
                setReference={setPaymentReference}
                receiptUrl={receiptUrl}
                onReceiptUploaded={setReceiptUrl}
              />
            )}

            {paymentMethod === "etisalat_cash" && (
              <ManualPaymentCard
                method="etisalat_cash"
                title="Etisalat Cash"
                targetIdentifier={vodafoneNumber}
                identifierLabel={
                  lang === "ar" ? "رقم محفظة اتصالات كاش" : "Restaurant Etisalat Cash Number"
                }
                amount={dynamicTotal}
                senderWallet={senderWallet}
                setSenderWallet={setSenderWallet}
                reference={paymentReference}
                setReference={setPaymentReference}
                receiptUrl={receiptUrl}
                onReceiptUploaded={setReceiptUrl}
              />
            )}

            {paymentMethod === "we_pay" && (
              <ManualPaymentCard
                method="we_pay"
                title="WE Pay"
                targetIdentifier={vodafoneNumber}
                identifierLabel={lang === "ar" ? "رقم محفظة وي باي" : "Restaurant WE Pay Number"}
                amount={dynamicTotal}
                senderWallet={senderWallet}
                setSenderWallet={setSenderWallet}
                reference={paymentReference}
                setReference={setPaymentReference}
                receiptUrl={receiptUrl}
                onReceiptUploaded={setReceiptUrl}
              />
            )}

            {paymentMethod === "card" && (
              <div className="rounded-2xl border border-blue-500/30 bg-blue-500/10 p-4 text-xs">
                <div className="flex items-center gap-2 font-bold text-foreground mb-1">
                  <CreditCard className="size-4 text-blue-500" />
                  <span>
                    {lang === "ar"
                      ? "بوابة الدفع الإلكتروني Paymob"
                      : "Paymob Egyptian Payment Gateway"}
                  </span>
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  {lang === "ar"
                    ? "تدعم البوابة بطاقات فيزا، ماستركارد، وميزة الوطنية. سيتم توجيهك بأمان لإتمام عملية الدفع بواسطة خادم آمن ومشفر 3D-Secure."
                    : "Supports Visa, Mastercard, and Egyptian Meeza cards. Your payment is verified with 3D-Secure through Supabase Edge Functions."}
                </p>
              </div>
            )}
          </section>
        </div>

        {/* Order Summary Sidebar */}
        <aside className="glass-2 specular-glow space-y-3.5 p-5 rounded-3xl shadow-xl lg:sticky lg:top-[90px]">
          <div className="flex items-center justify-between border-b border-border/70 pb-3">
            <h2 className="text-base font-extrabold text-foreground">{t("orderSummary")}</h2>
            <span className="text-xs font-bold text-muted-foreground">
              {cart.count} {t("items")}
            </span>
          </div>

          <ul className="max-h-56 space-y-2 overflow-y-auto text-xs pe-1">
            {cart.lines.map((l) => (
              <li key={l.lineId} className="flex justify-between gap-2 py-0.5">
                <span className="min-w-0 truncate text-foreground font-medium">
                  <span className="num font-bold text-accent">{l.quantity}×</span> {pick(l, "name")}
                </span>
                <span className="num shrink-0 font-bold">
                  {formatPrice(l.unitPrice * l.quantity, lang)}
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-1.5 border-t border-border/70 pt-3 text-xs">
            <Row label={t("subtotal")} value={formatPrice(cart.subtotal, lang)} />
            {cart.discount > 0 ? (
              <Row label={t("discount")} value={`- ${formatPrice(cart.discount, lang)}`} isGreen />
            ) : null}
            <Row
              label={t("deliveryFee")}
              value={
                cart.isFreeDelivery || !isDelivery
                  ? lang === "ar"
                    ? "مجاني"
                    : "FREE"
                  : formatPrice(zoneFee, lang)
              }
              isGreen={cart.isFreeDelivery || !isDelivery}
            />
          </div>

          <div className="flex justify-between border-t border-border/70 pt-2.5 text-lg font-black text-foreground">
            <span>{t("total")}</span>
            <span className="num text-accent">{formatPrice(dynamicTotal, lang)}</span>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="tap mt-2 flex w-full items-center justify-center rounded-full bg-accent py-3.5 font-black text-accent-foreground shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
          >
            {submitting ? t("placing") : t("placeOrder")}
          </button>

          <p className="text-center text-[11px] text-muted-foreground flex items-center justify-center gap-1">
            <Lock className="size-3 text-accent" />
            <span>
              {lang === "ar"
                ? "طلب آمن ومحمي بدون أي رسوم خفية"
                : "Secure ordering, zero hidden fees"}
            </span>
          </p>
        </aside>
      </form>

      <CustomerAuthDialog
        open={customerAuthOpen}
        onOpenChange={setCustomerAuthOpen}
        defaultTab="signin"
      />
    </main>
  );
}

function Field({
  label,
  error,
  id,
  children,
}: {
  label: string;
  error?: string | undefined;
  id: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-xs font-bold text-foreground">
        {label}
      </label>
      {children}
      {error ? <p className="mt-1 text-xs text-destructive font-semibold">{error}</p> : null}
    </div>
  );
}

function Row({ label, value, isGreen }: { label: string; value: string; isGreen?: boolean }) {
  return (
    <div className="flex justify-between">
      <span className="text-muted-foreground">{label}</span>
      <span
        className={cn(
          "num font-semibold",
          isGreen && "text-emerald-600 dark:text-emerald-400 font-bold",
        )}
      >
        {value}
      </span>
    </div>
  );
}
