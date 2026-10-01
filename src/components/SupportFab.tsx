import { useQuery } from "@tanstack/react-query";
import { MessageCircle } from "lucide-react";

import { useI18n } from "@/i18n";
import { branchQuery } from "@/lib/menu";

/** Persistent WhatsApp support button, offset above the mobile cart bar. */
export function SupportFab({ branchSlug }: { branchSlug: string }) {
  const { lang } = useI18n();
  const branch = useQuery(branchQuery(branchSlug));
  const phone = (branch.data?.phone ?? "").replace(/[^0-9]/g, "");
  if (!phone) return null;

  return (
    <a
      href={`https://wa.me/${phone}?text=${encodeURIComponent(
        lang === "ar" ? "مرحباً مطعم تاج محل 👋" : "Hello Taj Mahal 👋",
      )}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={lang === "ar" ? "تواصل معنا على واتساب" : "Contact us on WhatsApp"}
      className="fixed end-4 z-30 flex size-12 items-center justify-center rounded-full bg-emerald-500 text-white shadow-xl ring-1 ring-white/30 transition-transform hover:scale-105 active:scale-95 bottom-[calc(5.5rem+env(safe-area-inset-bottom))] lg:bottom-6"
    >
      <MessageCircle className="size-6" />
    </a>
  );
}
