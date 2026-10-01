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
    "absolute top-1/2 z-20 hidden size-11 -translate-y-1/2 items-center justify-center rounded-full border border-accent/30 bg-accent text-accent-foreground shadow-[0_6px_20px_rgba(0,0,0,0.22)] transition-opacity duration-200 hover:brightness-110 md:flex";

  return (
    <div className="relative">
      <div ref={el} className={cn("no-scrollbar overflow-x-auto overflow-y-hidden", className)}>
        {children}
      </div>
      <button
        type="button"
        aria-label={t("scrollPrev")}
        onClick={() => go(-1)}
        className={cn(btn, "start-1", arrowClassName, !canPrev && "pointer-events-none opacity-0")}
      >
        <PrevIcon className="size-5" />
      </button>
      <button
        type="button"
        aria-label={t("scrollNext")}
        onClick={() => go(1)}
        className={cn(btn, "end-1", arrowClassName, !canNext && "pointer-events-none opacity-0")}
      >
        <NextIcon className="size-5" />
      </button>
    </div>
  );
});
