import { ChevronLeft, ChevronRight } from "lucide-react";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";

import { useI18n } from "@/i18n";
import { cn } from "@/lib/utils";

/** Horizontal scroller with desktop arrow buttons; RTL-aware. */
export const ScrollRail = forwardRef<
  HTMLDivElement,
  { children: React.ReactNode; className?: string; arrowClassName?: string }
>(function ScrollRail({ children, className, arrowClassName }, ref) {
  const { t, dir } = useI18n();
  const el = useRef<HTMLDivElement>(null);
  useImperativeHandle(ref, () => el.current!);
  const [canPrev, setCanPrev] = useState(false);
  const [canNext, setCanNext] = useState(false);

  const update = useCallback(() => {
    const n = el.current;
    if (!n) return;
    const pos = Math.abs(n.scrollLeft); // negative in RTL
    const max = n.scrollWidth - n.clientWidth;
    setCanPrev(pos > 4);
    setCanNext(pos < max - 4);
  }, []);

  useEffect(() => {
    update();
    const n = el.current;
    if (!n) return;
    const ro = new ResizeObserver(update);
    ro.observe(n);
    n.addEventListener("scroll", update, { passive: true });
    return () => {
      ro.disconnect();
      n.removeEventListener("scroll", update);
    };
  }, [update, dir, children]);

  const go = (step: 1 | -1) => {
    const n = el.current;
    if (!n) return;
    const amount = n.clientWidth * 0.8 * step * (dir === "rtl" ? -1 : 1);
    n.scrollBy({ left: amount, behavior: "smooth" });
  };

  const PrevIcon = dir === "rtl" ? ChevronRight : ChevronLeft;
  const NextIcon = dir === "rtl" ? ChevronLeft : ChevronRight;
  const btn =
    "glass-2 specular-glow absolute top-1/2 z-20 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full! border border-white/50 dark:border-white/20 bg-background/70 dark:bg-card/70 backdrop-blur-xl shadow-[0_8px_20px_rgba(0,0,0,0.12),inset_0_1px_1px_rgba(255,255,255,0.7)] dark:shadow-[0_8px_24px_rgba(0,0,0,0.4),inset_0_1px_1px_rgba(255,255,255,0.15)] text-foreground transition-all duration-200 hover:scale-110 hover:border-accent/50 hover:bg-accent hover:text-accent-foreground hover:shadow-[0_0_20px_rgba(232,89,42,0.4)] active:scale-95 md:flex cursor-pointer";

  return (
    <div className="relative group/rail">
      <div
        ref={el}
        className={cn("no-scrollbar overflow-x-auto overflow-y-hidden touch-pan-x", className)}
      >
        {children}
      </div>
      <button
        type="button"
        aria-label={t("scrollPrev")}
        onClick={() => go(-1)}
        className={cn(btn, "start-2", arrowClassName, !canPrev && "pointer-events-none opacity-0")}
      >
        <PrevIcon className="size-5 transition-transform" />
      </button>
      <button
        type="button"
        aria-label={t("scrollNext")}
        onClick={() => go(1)}
        className={cn(btn, "end-2", arrowClassName, !canNext && "pointer-events-none opacity-0")}
      >
        <NextIcon className="size-5 transition-transform" />
      </button>
    </div>
  );
});
