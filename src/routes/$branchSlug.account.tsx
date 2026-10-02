import { useQuery } from "@tanstack/react-query";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import {
  ChevronLeft,
  Heart,
  LogIn,
  MapPin,
  Package,
  Trash2,
  User as UserIcon,
  UtensilsCrossed,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { CustomerAuthDialog } from "@/components/CustomerAuthDialog";
import { EmptyState } from "@/components/EmptyState";
import { useStorefront } from "@/components/storefront";
import { useI18n } from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { useCart } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { getItemsByIds, getOrderHistory } from "@/lib/orders.functions";
import { buildReorderLines } from "@/lib/reorder";
import type { Item } from "@/lib/types";
import { cn } from "@/lib/utils";
import { useWishlist } from "@/lib/wishlist";

export const Route = createFileRoute("/$branchSlug/account")({
  head: () => ({
    meta: [
      { title: "My Account — Taj Mahal" },
      { name: "description", content: "Your orders, favorites and saved addresses." },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountPage,
});

type Tab = "orders" | "favorites" | "addresses" | "profile";

interface SavedAddress {
  name: string;
  phone: string;
  area: string;
  address: string;
}

const STATUS_KEYS = {
  received: "statusReceived",
  confirmed: "statusConfirmed",
  preparing: "statusPreparing",
  out_for_delivery: "statusOutForDelivery",
  delivered: "statusDelivered",
  cancelled: "statusCancelled",
} as const;

function AccountPage() {
  const { branchSlug } = Route.useParams();
  const { t, lang, pick } = useI18n();
  const cart = useCart();
  const { openItem, setCartDrawerOpen } = useStorefront();
  const { favorites, toggleFavorite } = useWishlist();

  const [user, setUser] = useState<{ id: string; email: string } | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [tab, setTab] = useState<Tab>("orders");
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  const fetchHistoryFn = useServerFn(getOrderHistory);
  const fetchItemsFn = useServerFn(getItemsByIds);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (mounted) setUser(data.user ? { id: data.user.id, email: data.user.email ?? "" } : null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      setUser(session?.user ? { id: session.user.id, email: session.user.email ?? "" } : null);
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const historyQuery = useQuery({
    queryKey: ["order-history", user?.id, branchSlug],
    queryFn: () => fetchHistoryFn({ data: { branchSlug, limit: 20 } }),
    enabled: Boolean(user?.id),
  });

  const favoriteIds = useMemo(() => favorites.slice(0, 60), [favorites]);
  const favoritesQuery = useQuery({
    queryKey: ["favorite-items", favoriteIds.join(",")],
    queryFn: () => fetchItemsFn({ data: { ids: favoriteIds } }),
    enabled: favoriteIds.length > 0,
  });

  const handleReorder = async (order: any) => {
    const orderLines = (order.order_items ?? []) as {
      item_id: string | null;
      quantity: number;
    }[];
    const ids = [...new Set(orderLines.map((l) => l.item_id).filter(Boolean))] as string[];
    if (ids.length === 0) {
      toast.error(t("reorderEmpty"));
      return;
    }
    setReorderingId(order.id);
    try {
      const items = (await fetchItemsFn({ data: { ids } })) as unknown as Item[];
      const { lines, added } = buildReorderLines(items, orderLines);
      if (added === 0) {
        toast.error(t("reorderEmpty"));
        return;
      }
      lines.forEach((line) => cart.addLine(line));
      toast.success(t("reorderAdded", { n: added }), {
        action: { label: t("reorderViewCart"), onClick: () => setCartDrawerOpen(true) },
      });
    } catch {
      toast.error(t("orderFailed"));
    } finally {
      setReorderingId(null);
    }
  };

  if (!user) {
    return (
      <main id="main-content" className="mx-auto max-w-md px-4 py-20 text-center">
        <EmptyState
          icon={LogIn}
          title={t("account")}
          description={t("accountSignInPrompt")}
          action={
            <button
              type="button"
              onClick={() => setAuthOpen(true)}
              className="tap inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-extrabold text-accent-foreground shadow-md transition-all hover:scale-105 active:scale-95"
            >
              <LogIn className="size-4" />
              {lang === "ar" ? "تسجيل الدخول" : "Sign in"}
            </button>
          }
        />
        <CustomerAuthDialog open={authOpen} onOpenChange={setAuthOpen} defaultTab="signin" />
      </main>
    );
  }

  const TABS: { key: Tab; label: string; icon: typeof Package }[] = [
    { key: "orders", label: t("accountOrders"), icon: Package },
    { key: "favorites", label: t("accountFavorites"), icon: Heart },
    { key: "addresses", label: t("accountAddresses"), icon: MapPin },
    { key: "profile", label: t("accountProfile"), icon: UserIcon },
  ];

  return (
    <main id="main-content" className="mx-auto max-w-4xl space-y-5 p-4">
      <h1 className="text-2xl font-black sm:text-3xl">{t("account")}</h1>

      {/* Tabs */}
      <div className="glass-2 specular-glow flex gap-1 overflow-x-auto rounded-full p-1.5">
        {TABS.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={cn(
              "tap flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-extrabold transition-all sm:text-sm",
              tab === key
                ? "bg-accent text-accent-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className="size-3.5" />
            <span className="whitespace-nowrap">{label}</span>
          </button>
        ))}
      </div>

      {tab === "orders" ? (
        historyQuery.isLoading ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-3xl bg-muted/40" />
            ))}
          </div>
        ) : (historyQuery.data ?? []).length === 0 ? (
          <EmptyState
            icon={Package}
            title={t("accountNoOrders")}
            description={t("accountNoOrdersBody")}
            action={
              <Link
                to="/$branchSlug"
                params={{ branchSlug }}
                className="tap inline-flex items-center rounded-full bg-accent px-6 py-2.5 text-sm font-extrabold text-accent-foreground shadow-md"
              >
                {t("browseMenu")}
              </Link>
            }
          />
        ) : (
          <ul className="space-y-3">
            {(historyQuery.data ?? []).map((order: any) => {
              const statusKey = STATUS_KEYS[order.status as keyof typeof STATUS_KEYS];
              return (
                <li key={order.id} className="glass-card rounded-3xl p-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-3">
                    <div>
                      <span className="num text-base font-black text-accent">
                        #{order.order_number}
                      </span>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(order.created_at).toLocaleDateString(
                          lang === "ar" ? "ar-EG" : "en-GB",
                          { day: "numeric", month: "short", year: "numeric" },
                        )}
                      </p>
                    </div>
                    <div className="text-end">
                      {statusKey ? (
                        <span className="inline-block rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-black text-accent">
                          {t(statusKey)}
                        </span>
                      ) : null}
                      <p className="num mt-0.5 text-sm font-black text-foreground">
                        {formatPrice(order.total, lang)}
                      </p>
                    </div>
                  </div>

                  <ul className="mt-2.5 space-y-1 text-xs">
                    {(order.order_items ?? []).slice(0, 5).map((li: any, i: number) => (
                      <li key={i} className="flex justify-between gap-2">
                        <span className="truncate">
                          <span className="num font-bold text-accent">{li.quantity}×</span>{" "}
                          {pick(li, "name")}
                        </span>
                        <span className="num shrink-0 text-muted-foreground">
                          {formatPrice(li.unit_price * li.quantity, lang)}
                        </span>
                      </li>
                    ))}
                  </ul>

                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={reorderingId === order.id}
                      onClick={() => handleReorder(order)}
                      className="tap inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-xs font-black text-accent-foreground shadow-sm transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
                    >
                      <UtensilsCrossed className="size-3.5" />
                      {t("reorder")}
                    </button>
                    <Link
                      to="/$branchSlug/order/$orderId"
                      params={{ branchSlug, orderId: order.id }}
                      className="tap inline-flex items-center gap-1.5 rounded-full border border-border bg-background/60 px-4 py-2 text-xs font-bold text-foreground"
                    >
                      {lang === "ar" ? "تتبع الطلب" : "Track order"}
                      <ChevronLeft className="size-3.5 rtl:rotate-180" />
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )
      ) : null}

      {tab === "favorites" ? (
        favorites.length === 0 ? (
          <EmptyState
            icon={Heart}
            title={t("accountNoFavorites")}
            description={t("accountNoFavoritesBody")}
          />
        ) : favoritesQuery.isLoading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-40 animate-pulse rounded-3xl bg-muted/40" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(favoritesQuery.data as unknown as Item[])?.map((item) => (
              <div key={item.id} className="glass-card flex items-center gap-3 rounded-2xl p-3">
                {item.image_url ? (
                  <img
                    src={item.image_url}
                    alt={pick(item, "name")}
                    width={64}
                    height={64}
                    loading="lazy"
                    className="size-16 shrink-0 rounded-xl object-cover ring-1 ring-border"
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{pick(item, "name")}</p>
                  <p className="num text-xs font-black text-accent">
                    {formatPrice(item.base_price, lang)}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openItem(item)}
                      disabled={!item.is_available}
                      className="tap rounded-full bg-accent px-3 py-1 text-[11px] font-black text-accent-foreground disabled:opacity-50"
                    >
                      {item.is_available ? t("add") : t("unavailable")}
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(item.id)}
                      aria-label={t("remove")}
                      className="tap flex size-8 items-center justify-center rounded-full text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : null}

      {tab === "addresses" ? <AddressBook userId={user.id} /> : null}

      {tab === "profile" ? <ProfileForm userId={user.id} email={user.email ?? ""} /> : null}
    </main>
  );
}

function AddressBook({ userId }: { userId: string }) {
  const { t, lang } = useI18n();
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("taj_saved_addresses");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setAddresses(parsed);
      }
    } catch {
      /* ignore */
    }
    (supabase as any)
      .from("profiles")
      .select("addresses")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }: any) => {
        if (Array.isArray(data?.addresses) && data.addresses.length > 0) {
          setAddresses((prev) => {
            const merged = [...data.addresses, ...prev];
            const seen = new Set<string>();
            return merged.filter((a: SavedAddress) => {
              const key = `${a.name}|${a.address}`;
              if (seen.has(key)) return false;
              seen.add(key);
              return true;
            });
          });
        }
      })
      .catch(() => {});
  }, [userId]);

  const removeAt = (idx: number) => {
    setAddresses((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      try {
        localStorage.setItem("taj_saved_addresses", JSON.stringify(next.slice(0, 3)));
      } catch {
        /* ignore */
      }
      return next;
    });
  };

  if (addresses.length === 0) {
    return (
      <EmptyState
        icon={MapPin}
        title={t("accountNoAddresses")}
        description={t("accountNoAddressesBody")}
      />
    );
  }

  return (
    <ul className="space-y-2.5">
      {addresses.map((a, idx) => (
        <li
          key={`${a.address}-${idx}`}
          className="glass-card flex items-start gap-3 rounded-2xl p-4"
        >
          <MapPin className="mt-0.5 size-4 shrink-0 text-accent" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-foreground">{a.name}</p>
            <p className="text-xs text-muted-foreground">
              {a.area ? `${a.area} — ` : ""}
              {a.address}
            </p>
            {a.phone ? <p className="num text-[11px] text-muted-foreground">{a.phone}</p> : null}
          </div>
          <button
            type="button"
            onClick={() => removeAt(idx)}
            aria-label={t("deleteAddress")}
            className="tap flex size-9 shrink-0 items-center justify-center rounded-full text-destructive hover:bg-destructive/10"
          >
            <Trash2 className="size-4" />
          </button>
        </li>
      ))}
    </ul>
  );
}

function ProfileForm({ userId, email }: { userId: string; email: string }) {
  const { t, lang } = useI18n();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    (supabase as any)
      .from("profiles")
      .select("full_name, phone")
      .eq("user_id", userId)
      .maybeSingle()
      .then(({ data }: any) => {
        setFullName(data?.full_name ?? "");
        setPhone(data?.phone ?? "");
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [userId]);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { user_id: userId, full_name: fullName.trim(), phone: phone.trim() };
      const { error } = await (supabase as any)
        .from("profiles")
        .upsert(payload, { onConflict: "user_id" });
      if (error) throw error;
      await supabase.auth.updateUser({
        data: { full_name: payload.full_name, phone: payload.phone },
      });
      toast.success(lang === "ar" ? "تم حفظ البيانات" : "Profile saved");
    } catch {
      toast.error(lang === "ar" ? "تعذر حفظ البيانات" : "Could not save profile");
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-2xl border border-border bg-background/60 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/30";

  if (loading) {
    return <div className="h-48 animate-pulse rounded-3xl bg-muted/40" />;
  }

  return (
    <form onSubmit={save} className="glass-card max-w-lg space-y-4 rounded-3xl p-5 shadow-sm">
      <div>
        <label className="mb-1 block text-xs font-bold text-foreground" htmlFor="pf-email">
          {lang === "ar" ? "البريد الإلكتروني" : "Email"}
        </label>
        <input id="pf-email" value={email} disabled className={cn(inputClass, "opacity-60")} />
      </div>
      <div>
        <label className="mb-1 block text-xs font-bold text-foreground" htmlFor="pf-name">
          {t("fullName")}
        </label>
        <input
          id="pf-name"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-bold text-foreground" htmlFor="pf-phone">
          {t("phone")}
        </label>
        <input
          id="pf-phone"
          type="tel"
          dir="ltr"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          className={cn(inputClass, "num")}
        />
      </div>
      <button
        type="submit"
        disabled={saving}
        className="tap rounded-full bg-accent px-6 py-3 text-sm font-black text-accent-foreground shadow-md transition-all hover:scale-[1.02] active:scale-95 disabled:opacity-50"
      >
        {saving ? t("placing") : lang === "ar" ? "حفظ التغييرات" : "Save changes"}
      </button>
    </form>
  );
}
