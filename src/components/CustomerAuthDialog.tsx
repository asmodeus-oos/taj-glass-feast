import { useState } from "react";
import { Eye, EyeOff, Lock, LogIn, Mail, Phone, Shield, User, UserPlus } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useI18n } from "@/i18n";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

interface CustomerAuthDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultTab?: "signin" | "signup";
  onSuccess?: () => void;
}

export function CustomerAuthDialog({
  open,
  onOpenChange,
  defaultTab = "signin",
  onSuccess,
}: CustomerAuthDialogProps) {
  const { lang, dir } = useI18n();
  const [tab, setTab] = useState<"signin" | "signup">(defaultTab);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  // Form states
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      toast.error(
        lang === "ar" ? "يرجى ملء جميع الحقول المطلوبة" : "Please fill in all required fields",
      );
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (error) {
        toast.error(
          lang === "ar"
            ? "البريد الإلكتروني أو كلمة المرور غير صحيحة"
            : error.message || "Invalid email or password",
        );
        return;
      }

      if (data?.user) {
        toast.success(
          lang === "ar"
            ? `مرحباً بك مجدداً يا ${data.user.user_metadata?.["full_name"] || "عميلنا العزيز"}!`
            : `Welcome back, ${data.user.user_metadata?.["full_name"] || "valued customer"}!`,
        );
        onOpenChange(false);
        onSuccess?.();
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password || !fullName.trim()) {
      toast.error(
        lang === "ar"
          ? "يرجى إدخال الاسم، البريد الإلكتروني، وكلمة المرور"
          : "Please enter your name, email, and password",
      );
      return;
    }

    if (password.length < 6) {
      toast.error(
        lang === "ar"
          ? "يجب أن تكون كلمة المرور 6 أحرف على الأقل"
          : "Password must be at least 6 characters",
      );
      return;
    }

    setLoading(true);
    try {
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = fullName.trim();
      const cleanPhone = phone.trim();

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          data: {
            full_name: cleanName,
            phone: cleanPhone,
          },
        },
      });

      if (error) {
        toast.error(error.message);
        return;
      }

      if (data?.user) {
        // Automatically create customer profile
        try {
          await (supabase as any).from("profiles").upsert(
            {
              user_id: data.user.id,
              full_name: cleanName,
              phone: cleanPhone,
            },
            { onConflict: "user_id" },
          );

          // Assign default customer role
          await (supabase as any).from("user_roles").upsert(
            {
              user_id: data.user.id,
              role: "customer",
            },
            { onConflict: "user_id,role" },
          );
        } catch (profileErr) {
          console.warn("Could not backfill profile row automatically", profileErr);
        }

        toast.success(
          lang === "ar"
            ? "تم إنشاء حسابك بنجاح! تم تسجيل دخولك تلقائياً."
            : "Account created successfully! You are now logged in.",
        );
        onOpenChange(false);
        onSuccess?.();
      }
    } catch (err: any) {
      toast.error(err.message || "An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="glass-3 specular-glow border border-white/40 dark:border-white/15 bg-background/95 dark:bg-card/95 p-6 sm:p-8 rounded-3xl shadow-2xl backdrop-blur-3xl max-w-md w-[calc(100vw-2rem)]"
        dir={dir}
      >
        <DialogHeader className="text-start pb-2">
          <div className="flex items-center gap-3 mb-2">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-accent/15 p-1 ring-1 ring-accent/30 shadow-sm">
              <img
                src="/food/logo.png"
                alt="Taj Mahal"
                width={36}
                height={36}
                className="size-7 object-contain drop-shadow"
              />
            </div>
            <div>
              <DialogTitle className="text-lg font-black tracking-tight text-foreground">
                {lang === "ar" ? "حساب عملاء تاج محل" : "Taj Mahal Customer Account"}
              </DialogTitle>
              <DialogDescription className="text-xs text-muted-foreground mt-0.5">
                {lang === "ar"
                  ? "سجل دخولك أو أنشئ حساباً لمتابعة طلباتك وحفظ عناوينك"
                  : "Sign in or register to track orders and save delivery addresses"}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {/* Tab Switcher: Sign In vs Sign Up */}
        <div className="grid grid-cols-2 gap-1 rounded-2xl bg-muted/60 p-1 mb-4 border border-border/60">
          <button
            type="button"
            onClick={() => setTab("signin")}
            className={cn(
              "tap flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-black transition-all",
              tab === "signin"
                ? "bg-background text-foreground shadow-sm ring-1 ring-border/50"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <LogIn className="size-3.5" />
            <span>{lang === "ar" ? "تسجيل الدخول" : "Sign In"}</span>
          </button>
          <button
            type="button"
            onClick={() => setTab("signup")}
            className={cn(
              "tap flex items-center justify-center gap-2 rounded-xl py-2 text-xs font-black transition-all",
              tab === "signup"
                ? "bg-background text-foreground shadow-sm ring-1 ring-border/50"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <UserPlus className="size-3.5" />
            <span>{lang === "ar" ? "إنشاء حساب جديد" : "Create Account"}</span>
          </button>
        </div>

        {/* SIGN IN FORM */}
        {tab === "signin" ? (
          <form onSubmit={handleSignIn} className="space-y-3.5">
            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                {lang === "ar" ? "البريد الإلكتروني" : "Email Address"}
              </label>
              <div className="relative flex items-center">
                <Mail className="pointer-events-none absolute size-4 text-muted-foreground ltr:left-3.5 rtl:right-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-2xl border border-border/80 bg-background/70 py-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-accent focus:bg-background focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all ltr:pl-10 ltr:pr-3.5 rtl:pr-10 rtl:pl-3.5"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                {lang === "ar" ? "كلمة المرور" : "Password"}
              </label>
              <div className="relative flex items-center">
                <Lock className="pointer-events-none absolute size-4 text-muted-foreground ltr:left-3.5 rtl:right-3.5" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-border/80 bg-background/70 py-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-accent focus:bg-background focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all ltr:pl-10 ltr:pr-10 rtl:pr-10 rtl:pl-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label="Toggle password visibility"
                  className="tap absolute flex size-7 items-center justify-center rounded-full text-muted-foreground hover:text-foreground ltr:right-2 rtl:left-2"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="tap flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-3 text-xs font-black text-accent-foreground shadow-md transition-all hover:bg-accent/90 disabled:opacity-50 mt-2"
            >
              {loading ? (
                <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <>
                  <LogIn className="size-4" />
                  <span>{lang === "ar" ? "تسجيل الدخول" : "Sign In to Account"}</span>
                </>
              )}
            </button>
          </form>
        ) : (
          /* SIGN UP FORM */
          <form onSubmit={handleSignUp} className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                {lang === "ar" ? "الاسم بالكامل" : "Full Name"}
              </label>
              <div className="relative flex items-center">
                <User className="pointer-events-none absolute size-4 text-muted-foreground ltr:left-3.5 rtl:right-3.5" />
                <input
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder={lang === "ar" ? "محمد أحمد" : "Mohamed Ahmed"}
                  className="w-full rounded-2xl border border-border/80 bg-background/70 py-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-accent focus:bg-background focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all ltr:pl-10 ltr:pr-3.5 rtl:pr-10 rtl:pl-3.5"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                {lang === "ar" ? "رقم الهاتف / الواتساب" : "Phone / WhatsApp Number"}
              </label>
              <div className="relative flex items-center">
                <Phone className="pointer-events-none absolute size-4 text-muted-foreground ltr:left-3.5 rtl:right-3.5" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="01012345678"
                  className="w-full rounded-2xl border border-border/80 bg-background/70 py-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-accent focus:bg-background focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all ltr:pl-10 ltr:pr-3.5 rtl:pr-10 rtl:pl-3.5"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                {lang === "ar" ? "البريد الإلكتروني" : "Email Address"}
              </label>
              <div className="relative flex items-center">
                <Mail className="pointer-events-none absolute size-4 text-muted-foreground ltr:left-3.5 rtl:right-3.5" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full rounded-2xl border border-border/80 bg-background/70 py-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-accent focus:bg-background focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all ltr:pl-10 ltr:pr-3.5 rtl:pr-10 rtl:pl-3.5"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-foreground mb-1">
                {lang === "ar" ? "كلمة المرور (6 أحرف على الأقل)" : "Password (min 6 characters)"}
              </label>
              <div className="relative flex items-center">
                <Lock className="pointer-events-none absolute size-4 text-muted-foreground ltr:left-3.5 rtl:right-3.5" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded-2xl border border-border/80 bg-background/70 py-2.5 text-xs text-foreground placeholder:text-muted-foreground/60 focus:border-accent focus:bg-background focus:outline-none focus:ring-2 focus:ring-accent/20 transition-all ltr:pl-10 ltr:pr-10 rtl:pr-10 rtl:pl-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label="Toggle password visibility"
                  className="tap absolute flex size-7 items-center justify-center rounded-full text-muted-foreground hover:text-foreground ltr:right-2 rtl:left-2"
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="tap flex w-full items-center justify-center gap-2 rounded-2xl bg-accent py-3 text-xs font-black text-accent-foreground shadow-md transition-all hover:bg-accent/90 disabled:opacity-50 mt-2"
            >
              {loading ? (
                <div className="size-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <>
                  <UserPlus className="size-4" />
                  <span>{lang === "ar" ? "إنشاء حساب عميل جديد" : "Create Customer Account"}</span>
                </>
              )}
            </button>
          </form>
        )}

        {/* Staff Portal Link footer */}
        <div className="mt-4 pt-3.5 border-t border-border/60 text-center">
          <p className="text-[11px] text-muted-foreground mb-1.5">
            {lang === "ar"
              ? "هل أنت من طاقم عمل أو إدارة المطعم؟"
              : "Are you restaurant staff or management?"}
          </p>
          <a
            href="/staff/login"
            onClick={() => onOpenChange(false)}
            className="tap inline-flex items-center gap-1.5 text-xs font-black text-accent hover:underline"
          >
            <Shield className="size-3.5" />
            <span>
              {lang === "ar"
                ? "بوابة تسجيل دخول الموظفين (Staff Portal)"
                : "Go to Staff & Admin Portal"}
            </span>
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
}
