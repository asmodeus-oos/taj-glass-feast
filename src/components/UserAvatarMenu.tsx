import { Link } from "@tanstack/react-router";
import {
  FileText,
  FolderTree,
  Key,
  Languages,
  LogIn,
  LogOut,
  Moon,
  Package,
  Shield,
  ShoppingBag,
  Sparkles,
  Sun,
  User,
  UserPlus,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { CustomerAuthDialog } from "@/components/CustomerAuthDialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { useStaffAuth } from "@/lib/staff-auth";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

interface UserAvatarMenuProps {
  branchSlug: string;
}

export function UserAvatarMenu({ branchSlug: _branchSlug }: UserAvatarMenuProps) {
  const { lang, dir, toggleLang } = useI18n();
  const { staffUser, logout: staffLogout } = useStaffAuth();
  const { choice, cycle } = useTheme();
  const [supabaseUser, setSupabaseUser] = useState<any>(null);
  const [dbRole, setDbRole] = useState<string | null>(null);

  // Customer Auth Dialog state
  const [customerAuthOpen, setCustomerAuthOpen] = useState(false);
  const [customerAuthTab, setCustomerAuthTab] = useState<"signin" | "signup">("signin");

  // Sync Supabase Auth session & role
  useEffect(() => {
    const fetchSession = async () => {
      const { data } = await supabase.auth.getUser();
      const user = data?.user || null;
      setSupabaseUser(user);

      if (user?.id) {
        const { data: roles } = await (supabase as any)
          .from("user_roles")
          .select("role")
          .eq("user_id", user.id);

        if (roles && (roles as any[]).length > 0) {
          const roleList = (roles as any[]).map((r: any) => r.role);
          if (roleList.includes("owner")) setDbRole("owner");
          else if (roleList.includes("admin")) setDbRole("admin");
          else if (roleList.includes("manager")) setDbRole("manager");
          else if (roleList.includes("staff")) setDbRole("staff");
          else setDbRole("customer");
        } else {
          setDbRole("customer");
        }
      } else {
        setDbRole(null);
      }
    };

    fetchSession();

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSupabaseUser(session?.user || null);
      if (session?.user?.id) {
        (supabase as any)
          .from("user_roles")
          .select("role")
          .eq("user_id", session.user.id)
          .then(({ data: roles }: any) => {
            if (roles && (roles as any[]).length > 0) {
              const roleList = (roles as any[]).map((r: any) => r.role);
              if (roleList.includes("owner")) setDbRole("owner");
              else if (roleList.includes("admin")) setDbRole("admin");
              else if (roleList.includes("manager")) setDbRole("manager");
              else if (roleList.includes("staff")) setDbRole("staff");
              else setDbRole("customer");
            } else {
              setDbRole("customer");
            }
          });
      } else {
        setDbRole(null);
      }
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  const activeUser = staffUser || supabaseUser;
  const role = staffUser?.role || dbRole || (supabaseUser ? "customer" : null);
  const isStaff = Boolean(staffUser) || (role !== null && role !== "customer");

  const handleLogout = async () => {
    if (staffUser) staffLogout();
    await supabase.auth.signOut();
    setSupabaseUser(null);
    setDbRole(null);
    toast.success(lang === "ar" ? "تم تسجيل الخروج بنجاح" : "Signed out successfully");
  };

  const getInitials = () => {
    const email = staffUser?.email || supabaseUser?.email;
    if (email) {
      return email.slice(0, 2).toUpperCase();
    }
    return "";
  };

  const roleBadgeStyle = {
    owner: "bg-purple-500/20 text-purple-600 dark:text-purple-400 border-purple-500/40",
    admin: "bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/40",
    manager: "bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/40",
    staff: "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/40",
    customer: "bg-accent/20 text-accent border-accent/40",
  }[role || "customer"];

  return (
    <>
      <DropdownMenu dir={dir}>
        {/* Top Navbar Avatar Trigger Button */}
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label="User Account Menu"
            className={cn(
              "tap relative flex size-9 sm:size-10 shrink-0 items-center justify-center rounded-full transition-all duration-200 active:scale-95 outline-none select-none",
              activeUser
                ? "glass-2 border border-white/60 dark:border-white/20 shadow-md ring-2 ring-accent/30 hover:ring-accent"
                : "hover:bg-black/5 dark:hover:bg-white/10",
            )}
          >
            {activeUser ? (
              <div className="flex size-full items-center justify-center rounded-full bg-gradient-to-tr from-accent/30 to-amber-500/20 text-[11px] font-black tracking-wider text-foreground">
                {getInitials()}
              </div>
            ) : (
              <User className="size-4.5 sm:size-5 text-foreground/80 hover:text-foreground" />
            )}

            {/* Staff Indicator Pulse Dot */}
            {isStaff && (
              <span className="absolute -top-0.5 end-0 flex size-2.5 sm:size-3">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex size-2.5 sm:size-3 rounded-full bg-emerald-500 ring-1 ring-white dark:ring-black" />
              </span>
            )}
          </button>
        </DropdownMenuTrigger>

        {/* Portaled Liquid Glass Dropdown Popover */}
        <DropdownMenuContent
          align="end"
          sideOffset={10}
          collisionPadding={12}
          className="glass-3 specular-glow z-[100] w-72 max-w-[calc(100vw-1.5rem)] rounded-3xl border border-white/40 dark:border-white/15 bg-background/95 dark:bg-card/95 p-3 shadow-2xl backdrop-blur-3xl animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95"
        >
          {/* Mobile-only preferences: these toggles live in the header on ≥sm */}
          <div className="mb-2 flex items-center gap-2 sm:hidden">
            <button
              type="button"
              onClick={cycle}
              aria-label={lang === "ar" ? "تبديل المظهر" : "Toggle theme"}
              className="tap flex flex-1 items-center justify-center gap-2 rounded-xl border border-border/70 bg-background/60 px-3 py-2 text-xs font-black text-foreground"
            >
              {choice === "dark" ? (
                <Sun className="size-4 text-accent" />
              ) : (
                <Moon className="size-4 text-accent-secondary" />
              )}
              <span>{lang === "ar" ? "المظهر" : "Theme"}</span>
            </button>
            <button
              type="button"
              onClick={toggleLang}
              className="tap flex flex-1 items-center justify-center gap-2 rounded-xl border border-border/70 bg-background/60 px-3 py-2 text-xs font-black text-foreground"
            >
              <Languages className="size-4 text-accent" />
              <span>{lang === "ar" ? "EN" : "عربي"}</span>
            </button>
          </div>

          {/* Header User Card */}
          {activeUser ? (
            <div className="flex items-center gap-3 rounded-2xl border border-border/50 bg-background/60 p-3 mb-2">
              <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-sm font-black text-accent-foreground shadow-sm">
                {getInitials()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-black text-foreground">
                  {supabaseUser?.user_metadata?.full_name || activeUser.email}
                </p>
                {supabaseUser?.user_metadata?.full_name && (
                  <p className="truncate text-[10px] text-muted-foreground">{activeUser.email}</p>
                )}
                <div className="flex items-center gap-1.5 mt-1">
                  <span
                    className={cn(
                      "inline-block rounded-md border px-2 py-0.5 text-[9px] font-black uppercase tracking-wider",
                      roleBadgeStyle,
                    )}
                  >
                    {role}
                  </span>
                  {isStaff && (
                    <span className="text-[10px] text-muted-foreground font-bold">
                      Staff Member
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-border/50 bg-background/60 p-3 mb-2 text-center">
              <div className="mx-auto flex size-10 items-center justify-center rounded-2xl bg-accent/15 text-accent mb-2">
                <UtensilsCrossed className="size-5" />
              </div>
              <p className="text-xs font-black text-foreground">
                {lang === "ar" ? "مطعم تاج محل" : "Taj Mahal Restaurant"}
              </p>
              <p className="text-[10px] text-muted-foreground mt-0.5">
                {lang === "ar" ? "أهلاً بك! حساب الزائر" : "Welcome! Guest Visitor"}
              </p>
            </div>
          )}

          {/* CUSTOMER AUTHENTICATION (When NOT logged in) */}
          {!activeUser && (
            <div className="space-y-1.5 mb-2">
              <button
                type="button"
                onClick={() => {
                  setCustomerAuthTab("signin");
                  setCustomerAuthOpen(true);
                }}
                className="tap flex w-full items-center justify-between rounded-xl bg-accent px-3 py-2 text-xs font-black text-accent-foreground shadow-sm hover:bg-accent/90 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <LogIn className="size-4" />
                  <span>{lang === "ar" ? "تسجيل دخول العملاء" : "Customer Sign In"}</span>
                </div>
              </button>

              <button
                type="button"
                onClick={() => {
                  setCustomerAuthTab("signup");
                  setCustomerAuthOpen(true);
                }}
                className="tap group flex w-full items-center justify-between rounded-xl border border-border/80 bg-background/60 px-3 py-2 text-xs font-bold text-foreground hover:bg-accent/15 hover:text-accent hover:border-accent/30 transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2">
                  <UserPlus className="size-4 text-accent transition-transform duration-150 group-hover:scale-110" />
                  <span>{lang === "ar" ? "إنشاء حساب عميل جديد" : "Create Account"}</span>
                </div>
              </button>
            </div>
          )}

          {/* STAFF OPERATIONS SECTION (When logged in as staff) */}
          {isStaff && (
            <div className="space-y-1">
              <div className="px-2.5 py-1 text-[10px] font-black uppercase text-accent tracking-wider flex items-center justify-between">
                <span>{lang === "ar" ? "لوحة الإدارة والطاقم" : "Staff Operations"}</span>
                <Sparkles className="size-3 text-accent" />
              </div>

              <DropdownMenuItem asChild>
                <Link
                  to="/admin"
                  className="tap group flex w-full items-center justify-between rounded-xl border border-transparent px-3 py-2 text-xs font-bold text-foreground outline-none transition-all duration-150 hover:bg-accent/15 hover:text-accent hover:border-accent/25 focus:bg-accent/15 focus:text-accent focus:border-accent/25 data-[highlighted]:bg-accent/15 data-[highlighted]:text-accent data-[highlighted]:border-accent/25 cursor-pointer"
                >
                  <div className="flex items-center gap-2.5">
                    <ShoppingBag className="size-4 text-accent transition-transform duration-150 group-hover:scale-110 group-focus:scale-110 group-data-[highlighted]:scale-110" />
                    <span>{lang === "ar" ? "الطلبات الحية والمطبخ" : "Live Orders & Kitchen"}</span>
                  </div>
                  <span className="rounded-full border border-accent/30 bg-accent/20 px-2 py-0.5 text-[10px] font-black text-accent shadow-2xs">
                    Admin
                  </span>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <Link
                  to="/staff/products"
                  className="tap group flex w-full items-center gap-2.5 rounded-xl border border-transparent px-3 py-2 text-xs font-bold text-foreground outline-none transition-all duration-150 hover:bg-accent/15 hover:text-accent hover:border-accent/25 focus:bg-accent/15 focus:text-accent focus:border-accent/25 data-[highlighted]:bg-accent/15 data-[highlighted]:text-accent data-[highlighted]:border-accent/25 cursor-pointer"
                >
                  <Package className="size-4 text-accent transition-transform duration-150 group-hover:scale-110 group-focus:scale-110 group-data-[highlighted]:scale-110" />
                  <span>{lang === "ar" ? "إدارة المنتجات والمنيو" : "Products Catalog"}</span>
                </Link>
              </DropdownMenuItem>

              <DropdownMenuItem asChild>
                <Link
                  to="/staff/categories"
                  className="tap group flex w-full items-center gap-2.5 rounded-xl border border-transparent px-3 py-2 text-xs font-bold text-foreground outline-none transition-all duration-150 hover:bg-accent/15 hover:text-accent hover:border-accent/25 focus:bg-accent/15 focus:text-accent focus:border-accent/25 data-[highlighted]:bg-accent/15 data-[highlighted]:text-accent data-[highlighted]:border-accent/25 cursor-pointer"
                >
                  <FolderTree className="size-4 text-accent transition-transform duration-150 group-hover:scale-110 group-focus:scale-110 group-data-[highlighted]:scale-110" />
                  <span>{lang === "ar" ? "أقسام وقوائم الطعام" : "Categories"}</span>
                </Link>
              </DropdownMenuItem>

              {(role === "owner" || role === "admin") && (
                <>
                  <DropdownMenuItem asChild>
                    <Link
                      to="/staff/team"
                      className="tap group flex w-full items-center gap-2.5 rounded-xl border border-transparent px-3 py-2 text-xs font-bold text-foreground outline-none transition-all duration-150 hover:bg-accent/15 hover:text-accent hover:border-accent/25 focus:bg-accent/15 focus:text-accent focus:border-accent/25 data-[highlighted]:bg-accent/15 data-[highlighted]:text-accent data-[highlighted]:border-accent/25 cursor-pointer"
                    >
                      <Users className="size-4 text-accent transition-transform duration-150 group-hover:scale-110 group-focus:scale-110 group-data-[highlighted]:scale-110" />
                      <span>{lang === "ar" ? "طاقم العمل والدعوات" : "Staff Team"}</span>
                    </Link>
                  </DropdownMenuItem>

                  <DropdownMenuItem asChild>
                    <Link
                      to="/staff/audit"
                      className="tap group flex w-full items-center gap-2.5 rounded-xl border border-transparent px-3 py-2 text-xs font-bold text-foreground outline-none transition-all duration-150 hover:bg-accent/15 hover:text-accent hover:border-accent/25 focus:bg-accent/15 focus:text-accent focus:border-accent/25 data-[highlighted]:bg-accent/15 data-[highlighted]:text-accent data-[highlighted]:border-accent/25 cursor-pointer"
                    >
                      <FileText className="size-4 text-accent transition-transform duration-150 group-hover:scale-110 group-focus:scale-110 group-data-[highlighted]:scale-110" />
                      <span>{lang === "ar" ? "سجل العمليات (Audit)" : "Audit Logs"}</span>
                    </Link>
                  </DropdownMenuItem>
                </>
              )}

              <DropdownMenuSeparator className="my-1.5 opacity-60" />
            </div>
          )}

          {/* STOREFRONT & CUSTOMER LINKS */}
          <div className="space-y-1">
            {/* Customer storefront quick navigation when logged in as customer */}
            {!isStaff && activeUser && (
              <>
                <DropdownMenuItem asChild>
                  <Link
                    to="/$branchSlug/account"
                    params={{ branchSlug: "new-damietta" }}
                    className="tap group flex w-full items-center justify-between rounded-xl border border-transparent px-3 py-2 text-xs font-bold text-foreground outline-none transition-all duration-150 hover:bg-accent/15 hover:text-accent hover:border-accent/25 focus:bg-accent/15 focus:text-accent focus:border-accent/25 data-[highlighted]:bg-accent/15 data-[highlighted]:text-accent data-[highlighted]:border-accent/25 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <User className="size-4 text-accent transition-transform duration-150 group-hover:scale-110 group-focus:scale-110 group-data-[highlighted]:scale-110" />
                      <span>{lang === "ar" ? "حسابي وطلباتي" : "My Account & Orders"}</span>
                    </div>
                    <span className="rounded-full border border-accent/30 bg-accent/20 px-2 py-0.5 text-[10px] font-black text-accent shadow-2xs">
                      {lang === "ar" ? "حسابي" : "Account"}
                    </span>
                  </Link>
                </DropdownMenuItem>

                <DropdownMenuItem asChild>
                  <a
                    href="/new-damietta"
                    className="tap group flex w-full items-center justify-between rounded-xl border border-transparent px-3 py-2 text-xs font-bold text-foreground outline-none transition-all duration-150 hover:bg-accent/15 hover:text-accent hover:border-accent/25 focus:bg-accent/15 focus:text-accent focus:border-accent/25 data-[highlighted]:bg-accent/15 data-[highlighted]:text-accent data-[highlighted]:border-accent/25 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <UtensilsCrossed className="size-4 text-accent transition-transform duration-150 group-hover:scale-110 group-focus:scale-110 group-data-[highlighted]:scale-110" />
                      <span>{lang === "ar" ? "قائمة طعام المطعم" : "Restaurant Menu"}</span>
                    </div>
                    <span className="rounded-full border border-accent/30 bg-accent/20 px-2 py-0.5 text-[10px] font-black text-accent shadow-2xs">
                      Menu
                    </span>
                  </a>
                </DropdownMenuItem>

                <DropdownMenuItem asChild>
                  <a
                    href="/new-damietta/cart"
                    className="tap group flex w-full items-center justify-between rounded-xl border border-transparent px-3 py-2 text-xs font-bold text-foreground outline-none transition-all duration-150 hover:bg-accent/15 hover:text-accent hover:border-accent/25 focus:bg-accent/15 focus:text-accent focus:border-accent/25 data-[highlighted]:bg-accent/15 data-[highlighted]:text-accent data-[highlighted]:border-accent/25 cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5">
                      <ShoppingBag className="size-4 text-accent transition-transform duration-150 group-hover:scale-110 group-focus:scale-110 group-data-[highlighted]:scale-110" />
                      <span>{lang === "ar" ? "سلة المشتريات" : "My Cart"}</span>
                    </div>
                  </a>
                </DropdownMenuItem>

                <DropdownMenuSeparator className="my-1.5 opacity-60" />
              </>
            )}

            {/* Staff Portal Link for non-staff */}
            {!isStaff && (
              <DropdownMenuItem asChild>
                <a
                  href="/staff/login"
                  className="tap group flex w-full items-center justify-between rounded-xl border border-border/70 bg-muted/30 px-3 py-2 text-xs font-bold text-foreground outline-none transition-all duration-150 hover:bg-accent/15 hover:text-accent hover:border-accent/30 focus:bg-accent/15 focus:text-accent focus:border-accent/30 data-[highlighted]:bg-accent/15 data-[highlighted]:text-accent data-[highlighted]:border-accent/30 cursor-pointer mt-1"
                >
                  <div className="flex items-center gap-2.5">
                    <Shield className="size-3.5 text-accent transition-transform duration-150 group-hover:scale-110 group-focus:scale-110 group-data-[highlighted]:scale-110" />
                    <span>
                      {lang === "ar" ? "بوابة طاقم العمل والإدارة" : "Staff & Operations Portal"}
                    </span>
                  </div>
                  <Key className="size-3 text-accent transition-transform duration-150 group-hover:scale-110 group-focus:scale-110 group-data-[highlighted]:scale-110" />
                </a>
              </DropdownMenuItem>
            )}

            {/* Logout button */}
            {activeUser && (
              <DropdownMenuItem
                onSelect={handleLogout}
                className="tap group flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 py-2 text-xs font-black text-destructive outline-none transition-all duration-150 hover:bg-destructive/20 hover:border-destructive/50 focus:bg-destructive/20 focus:text-destructive focus:border-destructive/50 data-[highlighted]:bg-destructive/20 data-[highlighted]:text-destructive data-[highlighted]:border-destructive/50 cursor-pointer mt-1"
              >
                <LogOut className="size-4 transition-transform duration-150 group-hover:scale-110 group-focus:scale-110 group-data-[highlighted]:scale-110" />
                <span>{lang === "ar" ? "تسجيل الخروج" : "Sign Out"}</span>
              </DropdownMenuItem>
            )}
          </div>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Standalone Customer Auth Modal */}
      <CustomerAuthDialog
        open={customerAuthOpen}
        onOpenChange={setCustomerAuthOpen}
        defaultTab={customerAuthTab}
      />
    </>
  );
}
