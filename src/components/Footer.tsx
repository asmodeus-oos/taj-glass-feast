import { Link } from "@tanstack/react-router";
import { Clock, MapPin, Phone } from "lucide-react";

import { useI18n } from "@/i18n";
import { mapsUrl } from "@/lib/hours";
import type { Branch } from "@/lib/types";

export function Footer({ branch, branchSlug }: { branch?: Branch | null | undefined; branchSlug: string }) {
  const { t, pick } = useI18n();
  const hours = branch?.working_hours as Record<string, [string, string]> | undefined;
  const sat = hours?.["sat"];

  return (
    <footer className="relative mt-16 overflow-hidden border-t border-line">
      <div className="pointer-events-none absolute -top-32 start-1/2 size-96 -translate-x-1/2 rounded-full bg-accent/20 blur-3xl rtl:translate-x-1/2" />
      <div className="relative mx-auto max-w-6xl px-4 py-12">
        <div className="solid-card grid gap-8 rounded-xl p-6 sm:p-8 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img src="/food/logo.png" alt="" width={48} height={48} className="size-12" />
              <span className="text-xl font-extrabold">{branch ? pick(branch, "name") : t("brand")}</span>
            </div>
            <p className="max-w-xs text-sm text-muted-foreground">{t("footerTagline")}</p>
            <Link
              to="/$branchSlug"
              params={{ branchSlug }}
              className="tap inline-flex items-center rounded-full bg-accent px-6 font-bold text-accent-foreground transition-transform duration-200 hover:scale-[1.03]"
            >
              {t("footerOrderNow")}
            </Link>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wide text-accent">{t("footerVisit")}</h3>
            <a
              href={mapsUrl(branch?.lat ?? null, branch?.lng ?? null)}
              target="_blank"
              rel="noreferrer"
              className="flex gap-2 text-sm text-muted-foreground hover:text-foreground"
            >
              <MapPin className="mt-0.5 size-4 shrink-0" />
              {branch ? pick(branch, "address") : ""}
            </a>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wide text-accent">{t("footerHours")}</h3>
            <p className="flex gap-2 text-sm text-muted-foreground">
              <Clock className="mt-0.5 size-4 shrink-0" />
              <span>
                {t("footerDaily")} <span className="num" dir="ltr">{sat ? `${sat[0]} – ${sat[1]}` : ""}</span>
              </span>
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold uppercase tracking-wide text-accent">{t("footerContact")}</h3>
            <a
              href={`tel:${branch?.phone ?? ""}`}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
            >
              <Phone className="size-4 shrink-0" />
              <span className="num" dir="ltr">{branch?.phone}</span>
            </a>
            <Link
              to="/$branchSlug/cart"
              params={{ branchSlug }}
              className="block text-sm text-muted-foreground hover:text-foreground"
            >
              {t("cart")}
            </Link>
          </div>
        </div>
        <p className="mt-6 text-center text-xs text-muted-foreground">
          © <span className="num">{new Date().getFullYear()}</span> {branch ? pick(branch, "name") : t("brand")} · {t("footerRights")}
        </p>
      </div>
    </footer>
  );
}
