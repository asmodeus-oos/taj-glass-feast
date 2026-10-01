import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Lock, LogIn, Mail, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useI18n } from "@/i18n";
import { useStaffAuth } from "@/lib/staff-auth";

export const Route = createFileRoute("/staff/login")({
  head: () => ({
    meta: [
      { title: "Staff Portal Login — Taj Mahal" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: StaffLoginPage,
});

function StaffLoginPage() {
  const { lang, toggleLang } = useI18n();
  const { staffUser, login } = useStaffAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  // If already authenticated with staff permissions, go to products
  useEffect(() => {
    if (staffUser) {
      navigate({ to: "/staff/products" as any });
    }
  }, [staffUser, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) return;

    setLoading(true);
    const success = await login(email.trim(), password);
    setLoading(false);

    if (success) {
      toast.success(lang === "ar" ? "مرحباً بك في بوابة الإدارة" : "Welcome to the Staff Portal");
      navigate({ to: "/staff/products" as any });
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center p-4">
      {/* Background ambient blooms */}
      <div
        className="pointer-events-none absolute -top-40 start-1/2 size-96 -translate-x-1/2 rounded-full bg-accent/20 blur-3xl rtl:translate-x-1/2"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute bottom-0 end-10 size-72 rounded-full bg-accent-secondary/15 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-md space-y-3">
        {/* Top Action Bar: Back to Restaurant and Language switch */}
        <div className="flex items-center justify-between px-1">
          <a
            href="/new-damietta"
            className="tap inline-flex items-center gap-2 rounded-2xl glass-2 border border-border/70 px-3.5 py-1.5 text-xs font-bold text-muted-foreground hover:text-foreground hover:border-accent/40 transition-all shadow-xs"
            title={lang === "ar" ? "العودة للمطعم" : "Back to Restaurant"}
          >
            <ArrowLeft className="size-3.5 rtl:rotate-180" />
            <span>{lang === "ar" ? "العودة للمطعم" : "Back to Restaurant"}</span>
          </a>

          <button
            type="button"
            onClick={toggleLang}
            className="tap rounded-xl border border-border/70 glass-2 px-3 py-1.5 text-xs font-black text-foreground hover:bg-background/80"
          >
            {lang === "ar" ? "EN" : "عربي"}
          </button>
        </div>

        <div className="glass-3 specular-glow w-full rounded-3xl p-6 sm:p-8 shadow-2xl border border-border/80">
          {/* Top Header */}
          <div className="flex items-center gap-3 pb-6 border-b border-border/60">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-accent/15 p-1 ring-1 ring-accent/30 shadow-sm">
              <img
                src="/food/logo.png"
                alt="Logo"
                width={40}
                height={40}
                className="size-8 object-contain"
              />
            </div>
            <div>
              <h1 className="text-base font-black tracking-tight text-foreground">
                Taj Mahal Staff Portal
              </h1>
              <p className="text-[11px] text-muted-foreground">
                {lang === "ar" ? "بوابة إدارة المنتجات والمطعم" : "Products & Operations Portal"}
              </p>
            </div>
          </div>

          {/* Security Notice */}
          <div className="my-5 flex items-center gap-2 rounded-2xl border border-accent/20 bg-accent/5 p-3 text-xs text-muted-foreground">
            <ShieldAlert className="size-4 shrink-0 text-accent" />
            <span>
              {lang === "ar"
                ? "الدخول مقتصر على طاقم العمل المصرح له فقط. جميع محاولات الدخول مسجلة."
                : "Authorized personnel only. All access attempts are monitored and logged."}
            </span>
          </div>

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                {lang === "ar" ? "البريد الإلكتروني للعمل" : "Staff Email Address"}
              </label>
              <div className="relative">
                <input
                  type="email"
                  dir="ltr"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="staff@tajrestaurant.com"
                  className="w-full rounded-2xl border border-border bg-background/60 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/30 ps-10"
                />
                <Mail className="absolute top-1/2 -translate-y-1/2 start-3.5 size-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                {lang === "ar" ? "كلمة المرور" : "Password"}
              </label>
              <div className="relative">
                <input
                  type="password"
                  dir="ltr"
                  required
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-2xl border border-border bg-background/60 px-4 py-3 text-sm font-medium outline-none transition-all focus:border-accent focus:ring-2 focus:ring-accent/30 ps-10"
                />
                <Lock className="absolute top-1/2 -translate-y-1/2 start-3.5 size-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="tap mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-accent py-3.5 font-black text-accent-foreground shadow-lg transition-transform hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50"
            >
              <LogIn className="size-4" />
              <span>
                {loading
                  ? lang === "ar"
                    ? "جاري التحقق…"
                    : "Authenticating…"
                  : lang === "ar"
                    ? "تسجيل الدخول"
                    : "Sign in to Portal"}
              </span>
            </button>
          </form>

          <p className="mt-6 text-center text-[11px] text-muted-foreground">
            {lang === "ar"
              ? "لا تملك حساباً؟ اطلب دعوة من مالك أو مدير المطعم."
              : "No account? Contact the restaurant owner or admin for an invite."}
          </p>
        </div>
      </div>
    </div>
  );
}
