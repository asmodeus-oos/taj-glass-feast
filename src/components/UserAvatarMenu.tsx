import { Link } from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import {
  ChefHat,
  ChevronDown,
  Clock,
  FileText,
  FolderTree,
  Heart,
  Key,
  LogOut,
  Package,
  Shield,
  ShoppingBag,
  Sparkles,
  User,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { useI18n } from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { useStaffAuth } from "@/lib/staff-auth";
import { cn } from "@/lib/utils";

interface UserAvatarMenuProps {
  branchSlug: string;
}

export function UserAvatarMenu({ branchSlug }: UserAvatarMenuProps) {
  const { lang, dir } = useI18n();
  const { staffUser, logout: staffLogout } = useStaffAuth();
  const [open, setOpen] = useState(false);
  const [supabaseUser, setSupabaseUser] = useState<any>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // Check Supabase Auth state
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setSupabaseUser(data?.user || null);
    });

    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSupabaseUser(session?.user || null);
    });

    return () => {
      authListener.subscription.unsubscribe();
    };
  }, []);

  // Close on outside click & escape
  useEffect(() => {
    if (!open) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const activeUser = staffUser || supabaseUser;
  const isStaff = Boolean(staffUser);
  const role = staffUser?.role || (supabaseUser ? "customer" : null);

  const handleLogout = async () => {
    setOpen(false);
    if (staffUser) staffLogout();
    await supabase.auth.signOut();
    toast.success(lang === "ar" ? "تم تسجيل الخروج بنجاح" : "Signed out successfully");
  };

  const getInitials = () => {
    if (staffUser?.email) {
      return staffUser.email.slice(0, 2).toUpperCase();
    }
    if (supabaseUser?.email) {
      return supabaseUser.email.slice(0, 2).toUpperCase();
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
    <div className="relative" ref={menuRef}>
      {/* Top Navbar Avatar Trigger */}
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-label="User Account Menu"
        className={cn(
          "tap relative flex size-10 items-center justify-center rounded-full transition-all duration-200 active:scale-95",
          activeUser
            ? "glass-2 border border-white/60 dark:border-white/20 shadow-md ring-2 ring-accent/30 hover:ring-accent"
            : "hover:bg-black/5 dark:hover:bg-white/10"
        )}
      >
        {activeUser ? (
          <div className="flex size-full items-center justify-center rounded-full bg-gradient-to-tr from-accent/30 to-amber-500/20 text-[11px] font-black tracking-wider text-foreground">
            {getInitials()}
          </div>
        ) : (
          <User className="size-5 text-foreground/80 hover:text-foreground" />
        )}

        {/* Staff Indicator Pulse Dot */}
        {isStaff && (
          <span className="absolute -top-0.5 end-0 flex size-3">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex size-3 rounded-full bg-emerald-500 ring-1 ring-white dark:ring-black" />
          </span>
        )}
      </button>

      {/* Liquid Glass Dropdown Popover */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.95 }}
            transition={{ type: "spring", stiffness: 400, damping: 28 }}
            className={cn(
              "glass-3 specular-glow absolute top-12 z-50 w-72 rounded-3xl border border-white/40 dark:border-white/15 bg-background/80 dark:bg-card/85 p-3 shadow-2xl backdrop-blur-3xl",
              dir === "rtl" ? "left-0" : "right-0"
            )}
          >
            {/* Header User Card */}
            {activeUser ? (
              <div className="flex items-center gap-3 rounded-2xl border border-border/50 bg-background/50 p-3 mb-2">
                <div className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-accent text-sm font-black text-accent-foreground shadow-sm">
                  {getInitials()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-black text-foreground">
                    {activeUser.email}
                  </p>
                  <div className="flex items-center gap-1.5 mt-1">
                    <span
                      className={cn(
                        "inline-block rounded-md border px-2 py-0.5 text-[9px] font-black uppercase tracking-wider",
                        roleBadgeStyle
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
              <div className="rounded-2xl border border-border/50 bg-background/50 p-3 mb-2 text-center">
                <div className="mx-auto flex size-10 items-center justify-center rounded-2xl bg-accent/15 text-accent mb-2">
                  <UtensilsCrossed className="size-5" />
                </div>
                <p className="text-xs font-black text-foreground">Taj Mahal Damietta</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">
                  {lang === "ar"
                    ? "بوابة الزوار وطاقم العمل"
                    : "Storefront & Staff Access"}
                </p>
              </div>
            )}

            {/* Menu Links */}
            <div className="space-y-1 text-xs font-bold">
              {/* STAFF SECTION */}
              {isStaff ? (
                <>
                  <div className="px-2.5 py-1 text-[10px] font-black uppercase text-accent tracking-wider flex items-center justify-between">
                    <span>{lang === "ar" ? "لوحة الإدارة والطاقم" : "Staff Operations"}</span>
                    <Sparkles className="size-3 text-accent" />
                  </div>

                  <Link
                    to="/admin"
                    onClick={() => setOpen(false)}
                    className="tap flex items-center justify-between rounded-xl px-3 py-2 text-foreground hover:bg-accent/15 hover:text-accent transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <ShoppingBag className="size-4 text-accent" />
                      <span>{lang === "ar" ? "الطلبات الحية والمطبخ" : "Live Orders & Kitchen"}</span>
                    </div>
                    <span className="rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-black text-accent">
                      Admin
                    </span>
                  </Link>

                  <Link
                    to="/staff/products"
                    onClick={() => setOpen(false)}
                    className="tap flex items-center gap-2.5 rounded-xl px-3 py-2 text-foreground hover:bg-accent/15 hover:text-accent transition-colors"
                  >
                    <Package className="size-4 text-accent" />
                    <span>{lang === "ar" ? "إدارة المنتجات والمنيو" : "Products Catalog"}</span>
                  </Link>

                  <Link
                    to="/staff/categories"
                    onClick={() => setOpen(false)}
                    className="tap flex items-center gap-2.5 rounded-xl px-3 py-2 text-foreground hover:bg-accent/15 hover:text-accent transition-colors"
                  >
                    <FolderTree className="size-4 text-accent" />
                    <span>{lang === "ar" ? "أقسام وقوائم الطعام" : "Categories"}</span>
                  </Link>

                  {(staffUser?.role === "owner" || staffUser?.role === "admin") && (
                    <>
                      <Link
                        to="/staff/team"
                        onClick={() => setOpen(false)}
                        className="tap flex items-center gap-2.5 rounded-xl px-3 py-2 text-foreground hover:bg-accent/15 hover:text-accent transition-colors"
                      >
                        <Users className="size-4 text-accent" />
                        <span>{lang === "ar" ? "طاقم العمل والدعوات" : "Staff Team"}</span>
                      </Link>

                      <Link
                        to="/staff/audit"
                        onClick={() => setOpen(false)}
                        className="tap flex items-center gap-2.5 rounded-xl px-3 py-2 text-foreground hover:bg-accent/15 hover:text-accent transition-colors"
                      >
                        <FileText className="size-4 text-accent" />
                        <span>{lang === "ar" ? "سجل العمليات (Audit)" : "Audit Logs"}</span>
                      </Link>
                    </>
                  )}
                </>
              ) : null}

              {/* CUSTOMER / PUBLIC SECTION */}
              <div className="px-2.5 pt-2 pb-1 text-[10px] font-black uppercase text-muted-foreground tracking-wider">
                {lang === "ar" ? "الطلبات والمطعم" : "Customer Services"}
              </div>

              <Link
                to="/$branchSlug"
                params={{ branchSlug }}
                onClick={() => setOpen(false)}
                className="tap flex items-center gap-2.5 rounded-xl px-3 py-2 text-foreground hover:bg-background/80 transition-colors"
              >
                <UtensilsCrossed className="size-4 text-muted-foreground" />
                <span>{lang === "ar" ? "تصفح قائمة الطعام" : "Browse Menu"}</span>
              </Link>

              {/* Staff Portal Link for Guests */}
              {!activeUser && (
                <Link
                  to="/staff/login"
                  onClick={() => setOpen(false)}
                  className="tap flex items-center justify-between rounded-xl border border-accent/30 bg-accent/10 px-3 py-2 text-accent font-black hover:bg-accent/20 transition-all mt-1"
                >
                  <div className="flex items-center gap-2.5">
                    <Shield className="size-4 text-accent" />
                    <span>{lang === "ar" ? "تسجيل دخول الموظفين" : "Staff Portal Login"}</span>
                  </div>
                  <Key className="size-3.5" />
                </Link>
              )}
            </div>

            {/* Logout Action */}
            {activeUser && (
              <div className="mt-2 pt-2 border-t border-border/60">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="tap flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/30 bg-destructive/10 py-2.5 text-xs font-black text-destructive hover:bg-destructive/20 transition-colors"
                >
                  <LogOut className="size-4" />
                  <span>{lang === "ar" ? "تسجيل الخروج" : "Sign Out"}</span>
                </button>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
