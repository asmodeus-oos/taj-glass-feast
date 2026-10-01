import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  BarChart3,
  Clock,
  CreditCard,
  Eye,
  Filter,
  LogOut,
  MapPin,
  Package,
  Phone,
  Printer,
  RefreshCw,
  ShoppingBag,
  UtensilsCrossed,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useI18n } from "@/i18n";
import { StaffAuthProvider, useStaffAuth, type StaffUser } from "@/lib/staff-auth";
import { supabase } from "@/integrations/supabase/client";
import { useOrderChime } from "@/hooks/use-order-chime";
import { AdminAnalytics } from "@/components/staff/AdminAnalytics";
import { AdminHours } from "@/components/staff/AdminHours";
import { KitchenTicket } from "@/components/staff/KitchenTicket";
import {
  getAdminOrders,
  getAdminSettings,
  toggleItemAvailability,
  updateOrderStatus,
  updatePaymentConfig,
  updateZoneFee,
  verifyOrderPayment,
} from "@/lib/admin.functions";
import { EmptyState } from "@/components/EmptyState";
import { formatPrice } from "@/lib/format";
import { createInvalidateDebouncer } from "@/lib/realtime-debounce";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Portal — Taj Mahal New Damietta" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminRouteWrapper,
});

function AdminRouteWrapper() {
  return (
    <StaffAuthProvider>
      <AdminGuard />
    </StaffAuthProvider>
  );
}

function AdminGuard() {
  const { staffUser, loading, logout } = useStaffAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !staffUser) {
      toast.error("Please sign in with a staff account to access the Admin Portal.");
      navigate({ to: "/staff/login" as any });
    }
  }, [loading, staffUser, navigate]);

  if (loading || !staffUser) {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-3">
          <div className="size-10 animate-spin rounded-full border-4 border-accent border-t-transparent" />
          <p className="text-xs font-bold text-muted-foreground">Verifying staff credentials…</p>
        </div>
      </div>
    );
  }

  return <AdminDashboard staffUser={staffUser} onLogout={logout} />;
}

type Tab = "orders" | "analytics" | "payments" | "zones" | "hours" | "menu";

interface AdminDashboardProps {
  staffUser: StaffUser;
  onLogout: () => void;
}

function AdminDashboard({ staffUser, onLogout }: AdminDashboardProps) {
  const { lang, toggleLang } = useI18n();
  const { choice, cycle } = useTheme();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState<Tab>("orders");
  const [statusFilter, setStatusFilter] = useState("all");
  const [paymentFilter, setPaymentFilter] = useState("all");
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [ticketOrder, setTicketOrder] = useState<any | null>(null);
  const { enabled: soundOn, setEnabled: setSoundOn, play: playChime } = useOrderChime();
  const latestOrderRef = useRef<{ number: string | number; at: string } | null>(null);

  // Server functions
  const fetchOrdersFn = useServerFn(getAdminOrders);
  const fetchSettingsFn = useServerFn(getAdminSettings);
  const updateStatusFn = useServerFn(updateOrderStatus);
  const verifyPaymentFn = useServerFn(verifyOrderPayment);
  const updateConfigFn = useServerFn(updatePaymentConfig);
  const updateZoneFeeFn = useServerFn(updateZoneFee);
  const toggleItemFn = useServerFn(toggleItemAvailability);

  // Queries
  const ordersQuery = useQuery({
    queryKey: ["admin-orders", statusFilter, paymentFilter],
    queryFn: () =>
      fetchOrdersFn({
        data: {
          status: statusFilter,
          paymentStatus: paymentFilter,
          limit: 60,
        },
      }),
  });

  const settingsQuery = useQuery({
    queryKey: ["admin-settings"],
    queryFn: () => fetchSettingsFn(),
  });

  // Supabase Realtime Subscription for incoming orders & receipts
  useEffect(() => {
    // Realtime emits one event per changed row; debounce the refetch so a
    // multi-row status change (plus its payment write) costs one request.
    const { trigger, flush } = createInvalidateDebouncer(() =>
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] }),
    );

    const channel = supabase
      .channel("admin-orders-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, (payload) => {
        // Chime only for genuinely new incoming orders.
        if (payload.eventType === "INSERT") {
          const row = payload.new as { order_number?: string | number; created_at?: string };
          const key = String(row.order_number ?? "");
          const at = String(row.created_at ?? "");
          if (!latestOrderRef.current || latestOrderRef.current.at !== at) {
            latestOrderRef.current = { number: key, at };
            playChime();
            toast.success(lang === "ar" ? `طلب جديد #${key}` : `New order #${key}`, {
              duration: 8000,
            });
          }
        }
        trigger();
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "payments" }, () => {
        trigger();
      })
      .subscribe();

    return () => {
      flush();
      supabase.removeChannel(channel);
    };
  }, [queryClient, playChime, lang]);

  // Form states for settings
  const [vodafoneNumber, setVodafoneNumber] = useState("");
  const [instapayHandle, setInstapayHandle] = useState("");
  const [paymentMethods, setPaymentMethods] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (settingsQuery.data) {
      setVodafoneNumber(settingsQuery.data.vodafoneCashNumber);
      setInstapayHandle(settingsQuery.data.instapayHandle);
      setPaymentMethods(settingsQuery.data.paymentMethods);
    }
  }, [settingsQuery.data]);

  const orders = ordersQuery.data || [];
  const pendingReviewCount = orders.filter(
    (o: any) => o.payment_status === "pending_verification",
  ).length;

  const handleAdvanceStatus = async (orderId: string, nextStatus: any) => {
    try {
      await updateStatusFn({ data: { orderId, status: nextStatus } });
      toast.success(lang === "ar" ? "تم تحديث حالة الطلب" : "Order status updated");
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    } catch {
      toast.error(lang === "ar" ? "تعذر تحديث الحالة" : "Failed to update status");
    }
  };

  const handleVerifyPayment = async (orderId: string, verified: boolean) => {
    try {
      await verifyPaymentFn({ data: { orderId, verified } });
      toast.success(
        verified
          ? lang === "ar"
            ? "تم التحقق واعتماد الدفع بنجاح!"
            : "Payment verified and approved!"
          : lang === "ar"
            ? "تم رفض الإشعار"
            : "Payment rejected",
      );
      queryClient.invalidateQueries({ queryKey: ["admin-orders"] });
    } catch {
      toast.error(lang === "ar" ? "فشلت العملية" : "Action failed");
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await updateConfigFn({
        data: {
          paymentMethods,
          vodafoneCashNumber: vodafoneNumber,
          instapayHandle,
        },
      });
      toast.success(lang === "ar" ? "تم حفظ إعدادات الدفع بنجاح" : "Settings saved successfully");
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
    } catch {
      toast.error(lang === "ar" ? "تعذر حفظ الإعدادات" : "Failed to save settings");
    }
  };

  const handleToggleItem = async (itemId: string, currentVal: boolean) => {
    try {
      await toggleItemFn({ data: { itemId, isAvailable: !currentVal } });
      toast.success(lang === "ar" ? "تم تغيير حالة الوجبة" : "Item availability updated");
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
    } catch {
      toast.error(lang === "ar" ? "فشل التحديث" : "Failed to update");
    }
  };

  const handleUpdateZoneFee = async (zoneId: string, feePiasters: number) => {
    try {
      await updateZoneFeeFn({ data: { zoneId, deliveryFee: feePiasters } });
      toast.success(lang === "ar" ? "تم تعديل رسوم المنطقة" : "Zone fee updated");
      queryClient.invalidateQueries({ queryKey: ["admin-settings"] });
    } catch {
      toast.error(lang === "ar" ? "فشل تعديل الرسوم" : "Failed to update fee");
    }
  };

  return (
    <div className="min-h-dvh bg-background text-foreground">
      {/* Admin Navbar */}
      <header className="sticky top-0 z-40 border-b border-border/70 glass-2 px-4 py-3">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <a
              href="/new-damietta"
              className="tap flex size-9 items-center justify-center rounded-xl bg-accent/15 text-accent hover:bg-accent/25"
              title="Return to Storefront"
            >
              <ArrowLeft className="size-4 rtl:rotate-180" />
            </a>
            <div>
              <h1 className="text-base font-black tracking-tight flex items-center gap-2">
                <span>Taj Mahal Admin Portal</span>
                <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-black text-accent uppercase">
                  Staff
                </span>
              </h1>
              <p className="text-[11px] text-muted-foreground">
                New Damietta Restaurant Control Panel
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {pendingReviewCount > 0 && (
              <div className="hidden sm:flex items-center gap-1.5 rounded-full bg-amber-500/20 border border-amber-500/40 px-3 py-1 text-xs font-black text-amber-600 dark:text-amber-400">
                <Clock className="size-3.5 animate-spin" />
                <span>
                  {pendingReviewCount}{" "}
                  {lang === "ar" ? "إشعارات قيد المراجعة" : "receipts to verify"}
                </span>
              </div>
            )}

            <Link
              to="/staff/products"
              className="tap flex items-center gap-1.5 rounded-xl border border-border/70 bg-background/60 px-3 py-1.5 text-xs font-black text-foreground hover:bg-background shadow-xs"
              title="Staff Products Portal"
            >
              <Package className="size-3.5 text-accent" />
              <span className="hidden md:inline">
                {lang === "ar" ? "كتالوج المنتجات" : "Products"}
              </span>
            </Link>

            <button
              type="button"
              onClick={() => queryClient.invalidateQueries({ queryKey: ["admin-orders"] })}
              className="tap flex size-9 items-center justify-center rounded-xl border border-border bg-background/60 hover:bg-background"
              title="Refresh"
            >
              <RefreshCw
                className={cn("size-4", ordersQuery.isFetching && "animate-spin text-accent")}
              />
            </button>

            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              title={soundOn ? "Mute new-order sound" : "Unmute new-order sound"}
              aria-pressed={soundOn}
              className={cn(
                "tap flex size-9 items-center justify-center rounded-xl border bg-background/60",
                soundOn ? "border-accent/40 text-accent" : "border-border text-muted-foreground",
              )}
            >
              {soundOn ? <Volume2 className="size-4" /> : <VolumeX className="size-4" />}
            </button>

            <button
              type="button"
              onClick={cycle}
              className="tap flex size-9 items-center justify-center rounded-xl border border-border bg-background/60"
            >
              {choice === "dark" ? "🌙" : "☀️"}
            </button>

            <button
              type="button"
              onClick={toggleLang}
              className="tap rounded-xl border border-border bg-background/60 px-3 py-1.5 text-xs font-black"
            >
              {lang === "ar" ? "EN" : "عربي"}
            </button>

            <div className="hidden sm:flex items-center gap-2 border-s border-border/60 ps-2.5">
              <span className="rounded-lg bg-accent/15 px-2 py-0.5 text-[10px] font-black uppercase text-accent border border-accent/30">
                {staffUser.role}
              </span>
              <button
                type="button"
                onClick={onLogout}
                className="tap flex size-9 items-center justify-center rounded-xl border border-destructive/30 bg-destructive/10 text-destructive hover:bg-destructive/20"
                title="Sign out"
              >
                <LogOut className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-7xl p-4 sm:p-6 space-y-6">
        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-border/60 pb-3">
          <button
            type="button"
            onClick={() => setActiveTab("orders")}
            className={cn(
              "tap flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-black transition-all",
              activeTab === "orders"
                ? "bg-accent text-accent-foreground shadow-md"
                : "border border-border/80 bg-background/50 text-muted-foreground hover:bg-background",
            )}
          >
            <ShoppingBag className="size-4" />
            <span>{lang === "ar" ? "الطلبات الحية" : "Live Orders"}</span>
            <span className="num rounded-full bg-black/20 dark:bg-white/20 px-2 py-0.2 text-[10px]">
              {orders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            className={cn(
              "tap flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-black transition-all",
              activeTab === "analytics"
                ? "bg-accent text-accent-foreground shadow-md"
                : "border border-border/80 bg-background/50 text-muted-foreground hover:bg-background",
            )}
          >
            <BarChart3 className="size-4" />
            <span>{lang === "ar" ? "التحليلات" : "Analytics"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("payments")}
            className={cn(
              "tap flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-black transition-all",
              activeTab === "payments"
                ? "bg-accent text-accent-foreground shadow-md"
                : "border border-border/80 bg-background/50 text-muted-foreground hover:bg-background",
            )}
          >
            <CreditCard className="size-4" />
            <span>{lang === "ar" ? "إعدادات الدفع والمحافظ" : "Payment & Wallets"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("zones")}
            className={cn(
              "tap flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-black transition-all",
              activeTab === "zones"
                ? "bg-accent text-accent-foreground shadow-md"
                : "border border-border/80 bg-background/50 text-muted-foreground hover:bg-background",
            )}
          >
            <MapPin className="size-4" />
            <span>{lang === "ar" ? "مناطق ورسوم التوصيل" : "Delivery Zones"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("hours")}
            className={cn(
              "tap flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-black transition-all",
              activeTab === "hours"
                ? "bg-accent text-accent-foreground shadow-md"
                : "border border-border/80 bg-background/50 text-muted-foreground hover:bg-background",
            )}
          >
            <Clock className="size-4" />
            <span>{lang === "ar" ? "مواعيد العمل" : "Opening Hours"}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("menu")}
            className={cn(
              "tap flex items-center gap-2 rounded-2xl px-4 py-2 text-xs font-black transition-all",
              activeTab === "menu"
                ? "bg-accent text-accent-foreground shadow-md"
                : "border border-border/80 bg-background/50 text-muted-foreground hover:bg-background",
            )}
          >
            <UtensilsCrossed className="size-4" />
            <span>{lang === "ar" ? "توافر أطباق المنيو" : "Menu Availability"}</span>
          </button>
        </div>

        {/* TAB 1: LIVE ORDERS */}
        {activeTab === "orders" && (
          <div className="space-y-4">
            {/* Filters bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 glass-card rounded-2xl p-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground flex items-center gap-1">
                  <Filter className="size-3.5 text-accent" />
                  {lang === "ar" ? "تصفية الحالة:" : "Status:"}
                </span>
                {["all", "received", "confirmed", "preparing", "out_for_delivery", "delivered"].map(
                  (st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setStatusFilter(st)}
                      className={cn(
                        "tap rounded-xl px-3 py-1 text-xs font-bold transition-all",
                        statusFilter === st
                          ? "bg-accent text-accent-foreground shadow-xs"
                          : "bg-background/60 text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {st}
                    </button>
                  ),
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-muted-foreground">
                  {lang === "ar" ? "حالة الدفع:" : "Payment:"}
                </span>
                <select
                  value={paymentFilter}
                  onChange={(e) => setPaymentFilter(e.target.value)}
                  className="rounded-xl border border-border bg-background px-3 py-1 text-xs font-bold outline-none"
                >
                  <option value="all">All</option>
                  <option value="pending_verification">Pending Review</option>
                  <option value="paid">Paid</option>
                  <option value="unpaid">Unpaid (COD)</option>
                </select>
              </div>
            </div>

            {/* Orders Grid */}
            {orders.length === 0 ? (
              <EmptyState
                icon={ShoppingBag}
                title={lang === "ar" ? "لا توجد طلبات مطابقة" : "No orders found"}
                description={
                  lang === "ar"
                    ? "ستظهر الطلبات الجديدة هنا فور وصولها."
                    : "New incoming orders will appear here in real time."
                }
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {orders.map((o: any) => {
                  const receipt = o.receipt_url || o.payments?.[0]?.proof_url;
                  const sender = o.sender_wallet || o.payments?.[0]?.sender_wallet;
                  const ref = o.payment_reference || o.payments?.[0]?.reference;

                  return (
                    <div
                      key={o.id}
                      className={cn(
                        "glass-card flex flex-col justify-between rounded-3xl p-5 shadow-sm transition-all border",
                        o.payment_status === "pending_verification"
                          ? "border-amber-500/50 bg-amber-500/5"
                          : "border-border/70",
                      )}
                    >
                      <div className="space-y-3">
                        {/* Top row */}
                        <div className="flex items-start justify-between gap-2 border-b border-border/50 pb-3">
                          <div>
                            <span className="num text-lg font-black text-accent">
                              #{o.order_number}
                            </span>
                            <p className="text-[11px] text-muted-foreground">
                              {new Date(o.created_at).toLocaleTimeString([], {
                                hour: "2-digit",
                                minute: "2-digit",
                              })}
                            </p>
                            <button
                              type="button"
                              onClick={() => setTicketOrder(o)}
                              className="tap mt-1 inline-flex items-center gap-1 rounded-lg border border-border bg-background/60 px-2 py-1 text-[10px] font-black text-foreground hover:bg-background"
                            >
                              <Printer className="size-3 text-accent" />
                              {lang === "ar" ? "طباعة" : "Print"}
                            </button>
                          </div>
                          <div className="text-end">
                            <span
                              className={cn(
                                "inline-block rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase",
                                o.status === "delivered"
                                  ? "bg-emerald-500/20 text-emerald-600"
                                  : o.status === "cancelled"
                                    ? "bg-destructive/20 text-destructive"
                                    : "bg-accent/20 text-accent",
                              )}
                            >
                              {o.status}
                            </span>
                            <p className="num text-sm font-black text-foreground mt-0.5">
                              {formatPrice(o.total, lang)}
                            </p>
                          </div>
                        </div>

                        {/* Customer Information */}
                        <div className="text-xs space-y-1">
                          <p className="font-extrabold text-foreground">{o.customer_name}</p>
                          <a
                            href={`tel:${o.phone}`}
                            className="flex items-center gap-1.5 text-accent font-bold hover:underline"
                          >
                            <Phone className="size-3" />
                            <span className="num" dir="ltr">
                              {o.phone}
                            </span>
                          </a>
                          {o.order_type === "delivery" ? (
                            <p className="text-muted-foreground flex items-start gap-1">
                              <MapPin className="size-3 text-accent mt-0.5 shrink-0" />
                              <span>
                                {o.area} — {o.address}
                              </span>
                            </p>
                          ) : (
                            <span className="inline-block rounded-md bg-muted px-2 py-0.5 text-[10px] font-bold">
                              Pickup / الاستلام من الفرع
                            </span>
                          )}
                          {o.notes && (
                            <p className="mt-1 rounded-lg bg-background/80 p-2 text-[11px] italic text-muted-foreground">
                              "{o.notes}"
                            </p>
                          )}
                        </div>

                        {/* Order Items */}
                        <div className="rounded-2xl border border-border/50 bg-background/40 p-2.5 text-xs">
                          <ul className="space-y-1 max-h-32 overflow-y-auto pe-1">
                            {o.order_items?.map((item: any) => (
                              <li key={item.id} className="flex justify-between gap-2">
                                <span className="truncate">
                                  <span className="num font-bold text-accent">
                                    {item.quantity}×
                                  </span>{" "}
                                  {lang === "ar" ? item.name_ar : item.name_en}
                                </span>
                                <span className="num shrink-0 text-muted-foreground">
                                  {formatPrice(item.unit_price * item.quantity, lang)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        {/* Payment Verification Box */}
                        <div className="rounded-2xl border border-border/60 bg-background/50 p-3 space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-muted-foreground uppercase text-[10px]">
                              Payment: {o.payment_method}
                            </span>
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-[10px] font-black uppercase",
                                o.payment_status === "paid"
                                  ? "bg-emerald-500/20 text-emerald-600"
                                  : o.payment_status === "pending_verification"
                                    ? "bg-amber-500/20 text-amber-600 animate-pulse"
                                    : "bg-muted text-muted-foreground",
                              )}
                            >
                              {o.payment_status}
                            </span>
                          </div>

                          {sender && (
                            <p className="text-[11px] text-muted-foreground">
                              Sender:{" "}
                              <span className="num font-bold text-foreground" dir="ltr">
                                {sender}
                              </span>
                              {ref ? ` · Ref: ${ref}` : ""}
                            </p>
                          )}

                          {/* Screenshot Receipt Button */}
                          {receipt && (
                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/40">
                              <button
                                type="button"
                                onClick={() => setPreviewImage(receipt)}
                                className="tap flex items-center gap-1.5 text-accent font-bold hover:underline"
                              >
                                <Eye className="size-3.5" />
                                <span>
                                  {lang === "ar" ? "معاينة إشعار التحويل" : "View receipt"}
                                </span>
                              </button>

                              {o.payment_status === "pending_verification" && (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleVerifyPayment(o.id, true)}
                                    className="tap rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-black text-white hover:bg-emerald-700"
                                  >
                                    ✓ Approve
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleVerifyPayment(o.id, false)}
                                    className="tap rounded-lg bg-destructive px-2 py-1 text-[11px] font-black text-white hover:bg-destructive/80"
                                  >
                                    ✕
                                  </button>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Advance Order Status Actions */}
                      <div className="mt-4 pt-3 border-t border-border/60">
                        <div className="grid grid-cols-2 gap-1.5 text-[11px] font-black sm:grid-cols-4">
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(o.id, "confirmed")}
                            className={cn(
                              "tap rounded-lg p-1.5 text-center transition-all",
                              o.status === "confirmed"
                                ? "bg-accent text-accent-foreground font-black"
                                : "bg-background/60 hover:bg-background",
                            )}
                          >
                            Confirm
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(o.id, "preparing")}
                            className={cn(
                              "tap rounded-lg p-1.5 text-center transition-all",
                              o.status === "preparing"
                                ? "bg-accent text-accent-foreground font-black"
                                : "bg-background/60 hover:bg-background",
                            )}
                          >
                            Kitchen
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(o.id, "out_for_delivery")}
                            className={cn(
                              "tap rounded-lg p-1.5 text-center transition-all",
                              o.status === "out_for_delivery"
                                ? "bg-accent text-accent-foreground font-black"
                                : "bg-background/60 hover:bg-background",
                            )}
                          >
                            Driver
                          </button>
                          <button
                            type="button"
                            onClick={() => handleAdvanceStatus(o.id, "delivered")}
                            className={cn(
                              "tap rounded-lg p-1.5 text-center transition-all",
                              o.status === "delivered"
                                ? "bg-emerald-600 text-white font-black"
                                : "bg-background/60 hover:bg-background",
                            )}
                          >
                            Done
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === "analytics" && <AdminAnalytics />}

        {/* TAB: OPENING HOURS */}
        {activeTab === "hours" && <AdminHours />}

        {/* TAB 2: PAYMENT SETTINGS & WALLETS */}
        {activeTab === "payments" && (
          <div className="glass-card max-w-2xl rounded-3xl p-6 shadow-sm">
            <h2 className="text-base font-black text-foreground mb-4">
              {lang === "ar"
                ? "إعدادات وسائل الدفع والمحافظ المصرية"
                : "Payment Methods & Wallet Configuration"}
            </h2>

            <form onSubmit={handleSaveSettings} className="space-y-5">
              {/* Payment Methods Toggle List */}
              <div className="space-y-3">
                <label className="block text-xs font-bold uppercase text-muted-foreground">
                  {lang === "ar" ? "تفعيل / تعطيل طرق الدفع" : "Toggle Payment Gateways"}
                </label>
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {[
                    { key: "cod", label: "Cash on Delivery (الدفع كاش)" },
                    { key: "vodafone_cash", label: "Vodafone Cash (فودافون كاش)" },
                    { key: "instapay", label: "InstaPay (إنستاباي)" },
                    { key: "orange_cash", label: "Orange Cash (أورانج كاش)" },
                    { key: "etisalat_cash", label: "Etisalat Cash (اتصالات كاش)" },
                    { key: "we_pay", label: "WE Pay (وي باي)" },
                    { key: "card", label: "Paymob Cards (فيزا وماستركارد وميزة)" },
                  ].map(({ key, label }) => (
                    <label
                      key={key}
                      className="flex items-center justify-between rounded-2xl border border-border bg-background/50 p-3 text-xs font-bold cursor-pointer"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={Boolean(paymentMethods[key])}
                        onChange={(e) =>
                          setPaymentMethods((prev) => ({ ...prev, [key]: e.target.checked }))
                        }
                        className="size-4 rounded-md accent-accent"
                      />
                    </label>
                  ))}
                </div>
              </div>

              {/* Wallet Numbers & Handles */}
              <div className="grid gap-4 sm:grid-cols-2 pt-2">
                <div>
                  <label className="block text-xs font-bold mb-1">
                    {lang === "ar" ? "رقم محفظة فودافون كاش" : "Vodafone Cash Receiver Number"}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={vodafoneNumber}
                    onChange={(e) => setVodafoneNumber(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold mb-1">
                    {lang === "ar" ? "عنوان إنستاباي (InstaPay Handle / IPA)" : "InstaPay Handle"}
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={instapayHandle}
                    onChange={(e) => setInstapayHandle(e.target.value)}
                    className="w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-xs font-semibold outline-none focus:ring-2 focus:ring-accent"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="tap rounded-full bg-accent px-6 py-3 text-xs font-black text-accent-foreground shadow-md hover:scale-105"
              >
                {lang === "ar" ? "حفظ التغييرات" : "Save Changes"}
              </button>
            </form>
          </div>
        )}

        {/* TAB 3: DELIVERY ZONES */}
        {activeTab === "zones" && (
          <div className="glass-card max-w-3xl rounded-3xl p-6 shadow-sm">
            <h2 className="text-base font-black text-foreground mb-4">
              {lang === "ar"
                ? "مناطق ورسوم التوصيل بدمياط الجديدة"
                : "New Damietta Delivery Zones & Fees"}
            </h2>

            <div className="space-y-3">
              {(settingsQuery.data?.deliveryZones || []).map((zone: any) => (
                <div
                  key={zone.id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background/50 p-3 text-xs"
                >
                  <div>
                    <p className="font-extrabold text-foreground">
                      {zone.name_ar} · {zone.name_en}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      Order priority: #{zone.sort_order}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="num font-bold text-accent">
                      {Math.round(zone.delivery_fee / 100)} EGP
                    </span>
                    <input
                      type="number"
                      defaultValue={Math.round(zone.delivery_fee / 100)}
                      onBlur={(e) => {
                        const newFee = Number(e.target.value) * 100;
                        if (newFee >= 0) handleUpdateZoneFee(zone.id, newFee);
                      }}
                      className="w-20 rounded-lg border border-border bg-background px-2 py-1 text-xs text-center font-bold"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 4: MENU AVAILABILITY */}
        {activeTab === "menu" && (
          <div className="glass-card max-w-4xl rounded-3xl p-6 shadow-sm">
            <h2 className="text-base font-black text-foreground mb-4">
              {lang === "ar" ? "توافر أطباق المنيو (متاح / نفد)" : "Menu Item Availability"}
            </h2>

            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {(settingsQuery.data?.items || []).map((item: any) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 rounded-2xl border border-border bg-background/50 p-3 text-xs"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-foreground truncate">
                      {lang === "ar" ? item.name_ar : item.name_en}
                    </p>
                    <p className="num text-[11px] text-accent font-extrabold">
                      {formatPrice(item.base_price, lang)}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleToggleItem(item.id, item.is_available)}
                    className={cn(
                      "tap rounded-xl px-3 py-1 text-[11px] font-black transition-all",
                      item.is_available
                        ? "bg-emerald-500/20 text-emerald-600 border border-emerald-500/40"
                        : "bg-destructive/20 text-destructive border border-destructive/40",
                    )}
                  >
                    {item.is_available ? "Available" : "Sold Out"}
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>

      <KitchenTicket
        order={ticketOrder}
        branchName={lang === "ar" ? "تاج محل — دمياط الجديدة" : "Taj Mahal — New Damietta"}
        onClose={() => setTicketOrder(null)}
      />

      {/* Full Resolution Screenshot Receipt Modal */}
      <AnimatePresence>
        {previewImage && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <div
              className="fixed inset-0 bg-black/80 backdrop-blur-md"
              onClick={() => setPreviewImage(null)}
            />
            <div className="relative z-10 max-h-[90dvh] max-w-2xl overflow-hidden rounded-3xl bg-background p-4 shadow-2xl">
              <div className="flex items-center justify-between pb-3 border-b border-border">
                <span className="text-xs font-black">Customer Payment Screenshot</span>
                <button
                  type="button"
                  onClick={() => setPreviewImage(null)}
                  className="tap flex size-8 items-center justify-center rounded-full bg-muted"
                >
                  <X className="size-4" />
                </button>
              </div>
              <div className="mt-3 flex items-center justify-center overflow-auto max-h-[75vh]">
                <img
                  src={previewImage}
                  alt="Customer receipt"
                  className="rounded-2xl object-contain max-h-[70vh] shadow-lg"
                />
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
