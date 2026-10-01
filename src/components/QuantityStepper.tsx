import { Minus, Plus } from "lucide-react";

import { cn } from "@/lib/utils";

type Size = "sm" | "md";

const SIZES: Record<Size, { box: string; icon: string; value: string; gap: string }> = {
  sm: { box: "size-7", icon: "size-3.5", value: "w-6 text-xs", gap: "gap-1 px-1 py-0.5" },
  md: { box: "size-8", icon: "size-4", value: "w-8 text-sm", gap: "gap-1.5 px-2 py-1" },
};

/**
 * Accessible quantity stepper shared across cart, drawer and item detail.
 * Min/max clamping and the "decrement at minimum removes the line" behaviour
 * stay with the caller so each surface can pick the right semantics.
 */
export function QuantityStepper({
  value,
  onDecrement,
  onIncrement,
  size = "md",
  className,
  decrementLabel,
  incrementLabel,
  decrementDisabled,
  incrementDisabled,
}: {
  value: number;
  onDecrement: () => void;
  onIncrement: () => void;
  size?: Size;
  className?: string;
  decrementLabel?: string;
  incrementLabel?: string;
  decrementDisabled?: boolean;
  incrementDisabled?: boolean;
}) {
  const s = SIZES[size];
  return (
    <div
      className={cn(
        "inline-flex items-center rounded-full border border-border bg-background/50",
        s.gap,
        className,
      )}
    >
      <button
        type="button"
        aria-label={decrementLabel ?? "Decrease quantity"}
        disabled={decrementDisabled}
        onClick={onDecrement}
        className={cn(
          "tap flex items-center justify-center rounded-full text-foreground transition-colors hover:bg-black/5 active:scale-90 disabled:opacity-40 dark:hover:bg-white/10",
          s.box,
        )}
      >
        <Minus className={s.icon} />
      </button>
      <span className={cn("num text-center font-bold text-foreground", s.value)} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label={incrementLabel ?? "Increase quantity"}
        disabled={incrementDisabled}
        onClick={onIncrement}
        className={cn(
          "tap flex items-center justify-center rounded-full text-foreground transition-colors hover:bg-black/5 active:scale-90 disabled:opacity-40 dark:hover:bg-white/10",
          s.box,
        )}
      >
        <Plus className={s.icon} />
      </button>
    </div>
  );
}
