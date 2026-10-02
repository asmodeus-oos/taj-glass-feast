import { Link, Outlet, createFileRoute, useLocation, useNavigate } from "@tanstack/react-router";
import {
  FileText,
  FolderTree,
  LogOut,
  Menu,
  Moon,
  Package,
  ShoppingBag,
  Sun,
  Users,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { useI18n } from "@/i18n";
import { BackToHome } from "@/components/BackToHome";
import { StaffAuthProvider, useStaffAuth } from "@/lib/staff-auth";
import { useTheme } from "@/lib/theme";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/staff")({
  head: () => ({
    meta: [{ title: "Staff Portal — Taj Mahal" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: StaffRootLayout,
});

function StaffRootLayout() {
  return (
    <StaffAuthProvider>
      <StaffShell />
    </StaffAuthProvider>
  );
}

function StaffShell() {
  const { pathname } = useLocation();
  const { staffUser, loading, logout } = useStaffAuth();
  const navigate = useNavigate();
  const { lang, toggleLang, dir } = useI18n();
  const { choice, cycle } = useTheme();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const isLoginPage = pathname.endsWith("/login");

  // Route guard: if not authenticated and not on login page, redirect to login
  useEffect(() => {
    if (!loading && !staffUser && !isLoginPage) {
      navigate({ to: "/staff/login" as any });
    }
  }, [loading, staffUser, isLoginPage, navigate]);

  if (isLoginPage) {
    return <Outlet />;
  }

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

  const p = staffUser.permissions;

  const roleBadgeColor = {
    owner: "bg-purple-500/20 text-purple-600 dark:text-purple-400 border-purple-500/40",
    admin: "bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/40",
    manager: "bg-blue-500/20 text-blue-600 dark:text-blue-400 border-blue-500/40",
    staff: "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/40",
  }[staffUser.role];

  return (
    <div className="flex min-h-dvh bg-background text-foreground" dir={dir}>
      {/* Mobile Sidebar Backdrop */}
      {sidebarOpen && (
        <div
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
        />
      )}

      {/* Collapsible Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 start-0 z-50 flex w-64 flex-col border-e border-border/70 glass-2 transition-transform duration-300 ease-in-out lg:static lg:translate-x-0",
          sidebarOpen ? "translate-x-0" : dir === "rtl" ? "translate-x-full" : "-translate-x-full",
        )}
      >
        {/* Sidebar Header */}
        <div className="flex h-16 items-center justify-between border-b border-border/60 px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-accent/20 text-accent ring-1 ring-accent/30">
              <Package className="size-5" />
            </div>
            <div>
              <span className="text-sm font-black tracking-tight text-foreground">
                Staff Portal
              </span>
              <p className="text-[10px] text-muted-foreground">Taj Mahal Damietta</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="tap rounded-lg p-1 text-muted-foreground lg:hidden"
          >
            <X className="size-5" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 space-y-1 p-3 text-xs font-bold">
          <BackToHome variant="sidebar" onClick={() => setSidebarOpen(false)} />

          <div className="mt-3 space-y-1 border-t border-border/50 pt-3">
            <Link
              to="/admin"
              onClick={() => setSidebarOpen(false)}
              activeProps={{ className: "bg-accent text-accent-foreground shadow-sm" }}
              inactiveProps={{
                className: "text-muted-foreground hover:bg-background/80 hover:text-foreground",
              }}
              className="tap flex items-center gap-3 rounded-2xl px-3.5 py-2.5 transition-colors"
            >
              <ShoppingBag className="size-4" />
              <span>{lang === "ar" ? "الطلبات الحية والمطبخ" : "Live Orders & Ops"}</span>
            </Link>

            <Link
              to="/staff/products"
              onClick={() => setSidebarOpen(false)}
              activeProps={{ className: "bg-accent text-accent-foreground shadow-sm" }}
              inactiveProps={{
                className: "text-muted-foreground hover:bg-background/80 hover:text-foreground",
              }}
              className="tap flex items-center gap-3 rounded-2xl px-3.5 py-2.5 transition-colors"
            >
              <Package className="size-4" />
              <span>{lang === "ar" ? "إدارة المنتجات" : "Products Catalog"}</span>
            </Link>

            <Link
              to="/staff/categories"
              onClick={() => setSidebarOpen(false)}
              activeProps={{ className: "bg-accent text-accent-foreground shadow-sm" }}
              inactiveProps={{
                className: "text-muted-foreground hover:bg-background/80 hover:text-foreground",
              }}
              className="tap flex items-center gap-3 rounded-2xl px-3.5 py-2.5 transition-colors"
            >
              <FolderTree className="size-4" />
              <span>{lang === "ar" ? "أقسام المنيو" : "Categories"}</span>
            </Link>

            {p.canViewAuditLogs && (
              <Link
                to="/staff/audit"
                onClick={() => setSidebarOpen(false)}
                activeProps={{ className: "bg-accent text-accent-foreground shadow-sm" }}
                inactiveProps={{
                  className: "text-muted-foreground hover:bg-background/80 hover:text-foreground",
                }}
                className="tap flex items-center gap-3 rounded-2xl px-3.5 py-2.5 transition-colors"
              >
                <FileText className="size-4" />
                <span>{lang === "ar" ? "سجل العمليات (Audit)" : "Audit Log"}</span>
              </Link>
            )}

            {p.canManageStaff && (
              <Link
                to="/staff/team"
                onClick={() => setSidebarOpen(false)}
                activeProps={{ className: "bg-accent text-accent-foreground shadow-sm" }}
                inactiveProps={{
                  className: "text-muted-foreground hover:bg-background/80 hover:text-foreground",
                }}
                className="tap flex items-center gap-3 rounded-2xl px-3.5 py-2.5 transition-colors"
              >
                <Users className="size-4" />
                <span>{lang === "ar" ? "طاقم العمل والدعوات" : "Staff Team"}</span>
              </Link>
            )}
          </div>
        </nav>

        {/* Sidebar Footer User Info */}
        <div className="border-t border-border/60 p-4">
          <div className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="truncate text-xs font-black text-foreground">{staffUser.email}</p>
              <span
                className={cn(
                  "inline-block rounded-md border px-2 py-0.5 text-[10px] font-black uppercase tracking-wider mt-1",
                  roleBadgeColor,
                )}
              >
                {staffUser.role}
              </span>
            </div>
            <button
              type="button"
              onClick={logout}
              className="tap flex size-8 items-center justify-center rounded-xl bg-destructive/10 text-destructive hover:bg-destructive/20"
              title="Sign out"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border/60 glass-1 px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="tap flex size-9 items-center justify-center rounded-xl border border-border bg-background/60 lg:hidden"
            aria-label="Toggle menu"
          >
            <Menu className="size-5" />
          </button>

          {/* Always reachable, including when the sidebar is collapsed on desktop */}
          <BackToHome variant="icon" className="hidden lg:flex" />

          <div className="ms-auto flex items-center gap-2.5">
            {/* Theme Toggle */}
            <button
              type="button"
              onClick={cycle}
              className="tap flex size-9 items-center justify-center rounded-xl border border-border bg-background/60 hover:bg-background"
              title="Toggle theme"
            >
              {choice === "dark" ? (
                <Moon className="size-4 text-accent-secondary" />
              ) : (
                <Sun className="size-4 text-accent" />
              )}
            </button>

            {/* Language Switch */}
            <button
              type="button"
              onClick={toggleLang}
              className="tap rounded-xl border border-border bg-background/60 px-3 py-1.5 text-xs font-black hover:bg-background"
            >
              {lang === "ar" ? "EN" : "عربي"}
            </button>
          </div>
        </header>

        {/* Page Content */}
        <main id="main-content" className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
