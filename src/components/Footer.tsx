import { Link } from "@tanstack/react-router";
import {
  Banknote,
  Clock,
  Compass,
  CreditCard,
  ExternalLink,
  Heart,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

import { useI18n } from "@/i18n";
import { isOpenNow, mapsUrl } from "@/lib/hours";
import type { Branch } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Footer({
  branch,
  branchSlug,
}: {
  branch?: Branch | null | undefined;
  branchSlug: string;
}) {
  const { t, pick, lang, dir } = useI18n();
  const hours = branch?.working_hours as Record<string, [string, string]> | undefined;
  const sat = hours?.["sat"];
  const open = isOpenNow(hours);

  return (
    <footer className="relative mt-20 overflow-hidden border-t border-border/60">
      {/* Background Ambient Glow Bloom */}
      <div
        className="pointer-events-none absolute -bottom-32 start-1/2 size-96 -translate-x-1/2 rounded-full bg-accent/15 blur-3xl rtl:translate-x-1/2"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute top-0 end-10 size-64 rounded-full bg-accent-secondary/10 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative mx-auto max-w-6xl px-4 py-12 sm:py-16">
        {/* Main Liquid Glass Container */}
        <div className="glass-2 specular-glow overflow-hidden rounded-3xl p-6 sm:p-10 shadow-2xl">
          <div className="grid gap-8 md:grid-cols-12 lg:gap-10">
            {/* Column 1: Brand & Live Status (5 cols) */}
            <div className="space-y-4 md:col-span-5">
              <div className="flex items-center gap-3">
                <div className="relative flex size-12 items-center justify-center rounded-2xl bg-accent/15 p-1 ring-1 ring-accent/30 shadow-sm">
                  <img
                    src="/food/logo.png"
                    alt=""
                    width={48}
                    height={48}
                    className="size-9 object-contain drop-shadow-xs"
                  />
                </div>
                <div>
                  <h2 className="text-xl font-black tracking-tight text-foreground">
                    {branch ? pick(branch, "name") : t("brand")}
                  </h2>
                  <p className="text-xs font-semibold text-muted-foreground">
                    {lang === "ar" ? "مطعم ومطبخ تاج محل" : "Taj Mahal Restaurant & Kitchen"}
                  </p>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm max-w-sm">
                {t("footerTagline")}
              </p>

              {/* Live Opening Status Badge */}
              <div className="inline-flex items-center gap-2 rounded-full border border-border/80 bg-background/60 px-3.5 py-1.5 shadow-xs backdrop-blur-md">
                <span
                  className={cn(
                    "size-2 rounded-full",
                    open
                      ? "bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.8)] animate-pulse"
                      : "bg-amber-500"
                  )}
                />
                <span className="text-xs font-extrabold text-foreground">
                  {open ? t("footerOpenNow") : t("footerClosedNow")}
                </span>
              </div>

              {/* Quick Order CTA */}
              <div className="pt-2">
                <Link
                  to="/$branchSlug"
                  params={{ branchSlug }}
                  className="tap inline-flex items-center gap-2 rounded-full bg-accent px-6 py-3 text-xs font-black text-accent-foreground shadow-lg transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
                >
                  <Sparkles className="size-4" />
                  <span>{t("footerOrderNow")}</span>
                </Link>
              </div>
            </div>

            {/* Column 2: Quick Links (2 cols) */}
            <div className="space-y-3 md:col-span-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-accent">
                {t("footerQuickLinks")}
              </h3>
              <ul className="space-y-2 text-xs font-semibold">
                <li>
                  <Link
                    to="/$branchSlug"
                    params={{ branchSlug }}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {t("footerMenu")}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/$branchSlug/cart"
                    params={{ branchSlug }}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {t("cart")}
                  </Link>
                </li>
                <li>
                  <Link
                    to="/$branchSlug/checkout"
                    params={{ branchSlug }}
                    className="text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {t("checkout")}
                  </Link>
                </li>
              </ul>
            </div>

            {/* Column 3: Hours & Working Schedule (2 cols) */}
            <div className="space-y-3 md:col-span-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-accent">
                {t("footerHours")}
              </h3>
              <div className="space-y-1.5 text-xs text-muted-foreground font-semibold">
                <div className="flex items-start gap-1.5">
                  <Clock className="size-4 shrink-0 text-accent mt-0.5" />
                  <div>
                    <p className="text-foreground font-bold">{t("footerDaily")}</p>
                    <p className="num text-[11px] text-muted-foreground" dir="ltr">
                      {sat ? `${sat[0]} – ${sat[1]}` : "13:00 – 02:00"}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Column 4: Visit & Contact (3 cols) */}
            <div className="space-y-3 md:col-span-3">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-accent">
                {t("footerContact")}
              </h3>

              <div className="space-y-2.5 text-xs">
                {/* Location */}
                <a
                  href={mapsUrl(branch?.lat ?? 31.4398, branch?.lng ?? 31.6705)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-start gap-2 text-muted-foreground hover:text-foreground transition-colors group"
                >
                  <MapPin className="size-4 shrink-0 text-accent mt-0.5 group-hover:scale-110 transition-transform" />
                  <span className="leading-snug">
                    {branch ? pick(branch, "address") : "المنطقة المركزية، دمياط الجديدة"}
                  </span>
                </a>

                {/* Phone Dial */}
                {branch?.phone ? (
                  <a
                    href={`tel:${branch.phone}`}
                    className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors group"
                  >
                    <Phone className="size-4 shrink-0 text-accent group-hover:scale-110 transition-transform" />
                    <span className="num font-bold" dir="ltr">{branch.phone}</span>
                  </a>
                ) : null}

                {/* WhatsApp Order Action */}
                <a
                  href={`https://wa.me/201023456789?text=${encodeURIComponent(
                    "مرحباً مطعم تاج محل، أود الاستفسار عن القائمة والطلب"
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="tap mt-2 inline-flex items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs font-bold text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 transition-all"
                >
                  <MessageCircle className="size-3.5" />
                  <span>{t("footerWhatsApp")}</span>
                </a>
              </div>
            </div>
          </div>

          {/* Egyptian Payment Badges Strip */}
          <div className="mt-8 pt-6 border-t border-border/60">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <span className="text-xs font-bold text-muted-foreground">
                {t("footerPayments")}
              </span>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span className="rounded-lg border border-border/80 bg-background/60 px-2.5 py-1 text-[11px] font-black text-rose-500">
                  Vodafone Cash
                </span>
                <span className="rounded-lg border border-border/80 bg-background/60 px-2.5 py-1 text-[11px] font-black text-purple-500">
                  InstaPay
                </span>
                <span className="rounded-lg border border-border/80 bg-background/60 px-2.5 py-1 text-[11px] font-black text-blue-500">
                  Visa / Mastercard
                </span>
                <span className="rounded-lg border border-border/80 bg-background/60 px-2.5 py-1 text-[11px] font-black text-emerald-500">
                  Meeza ميزة
                </span>
                <span className="rounded-lg border border-border/80 bg-background/60 px-2.5 py-1 text-[11px] font-black text-foreground">
                  Cash on Delivery
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Rights & Craftsmanship Tag */}
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-center text-xs text-muted-foreground">
          <p className="flex items-center gap-2">
            <span>© <span className="num">{new Date().getFullYear()}</span> {branch ? pick(branch, "name") : t("brand")} · {t("footerRights")}</span>
            <span>·</span>
            <Link to="/admin" className="hover:text-accent font-semibold transition-colors">
              {lang === "ar" ? "لوحة الإدارة" : "Staff Portal"}
            </Link>
          </p>
          <p className="flex items-center gap-1.5 text-[11px]">
            <span>{t("footerMadeWith")}</span>
            <Heart className="size-3 text-accent fill-accent" />
          </p>
        </div>
      </div>
    </footer>
  );
}
