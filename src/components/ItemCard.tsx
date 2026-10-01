import { motion } from "framer-motion";

import { useI18n } from "@/i18n";
import { itemPriceLabel } from "@/lib/format";
import type { Item } from "@/lib/types";
import { cn } from "@/lib/utils";

const BADGES = ["bestseller", "spicy", "new"] as const;

export function ItemCard({
  item,
  index = 0,
  onSelect,
  reveal = true,
}: {
  item: Item;
  index?: number;
  onSelect: (item: Item) => void;
  /** Set false inside horizontal rails so cards don't shift while scrolling. */
  reveal?: boolean;
}) {
  const { t, pick, lang } = useI18n();
  const badge = BADGES.find((b) => item.tags?.includes(b));
  const disabled = !item.is_available;

  return (
    <motion.button
      type="button"
      {...(reveal
        ? {
            initial: { opacity: 0, y: 12 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, margin: "-40px" },
            transition: {
              duration: 0.32,
              delay: Math.min(index, 8) * 0.04,
              ease: "easeOut" as const,
            },
          }
        : {})}
      onClick={() => !disabled && onSelect(item)}
      aria-disabled={disabled}
      className={cn(
        "solid-card group tap flex h-full w-full flex-col overflow-hidden rounded-lg text-start transition-transform duration-200 ease-out",
        disabled ? "cursor-not-allowed opacity-70" : "hover:-translate-y-0.5",
      )}
    >
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-muted">
        {item.image_url ? (
          <img
            src={item.image_url}
            alt={pick(item, "name")}
            loading="lazy"
            width={800}
            height={600}
            className={cn(
              "absolute inset-0 block h-full w-full object-cover object-center transition-transform duration-300 ease-out",
              disabled ? "grayscale" : "group-hover:scale-[1.03]",
            )}
          />
        ) : null}
        {badge ? (
          <span className="glass absolute top-2 rounded-sm px-2 py-1 text-[11px] font-semibold ltr:left-2 rtl:right-2">
            {t(badge)}
          </span>
        ) : null}
        {disabled ? (
          <span className="absolute inset-x-0 bottom-0 bg-primary/85 px-3 py-1.5 text-center text-xs font-medium text-primary-foreground">
            {t("unavailable")}
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col space-y-1.5 p-3">
        <h3 className="font-semibold leading-tight">{pick(item, "name")}</h3>
        {pick(item, "description") ? (
          <p className="clamp-2 text-sm text-muted-foreground">{pick(item, "description")}</p>
        ) : null}
        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <span className="num text-sm font-bold text-accent">{itemPriceLabel(item, lang)}</span>
          {item.calories ? (
            <span className="num text-xs text-muted-foreground">
              {t("calories", { n: item.calories })}
            </span>
          ) : null}
        </div>
      </div>
    </motion.button>
  );
}
