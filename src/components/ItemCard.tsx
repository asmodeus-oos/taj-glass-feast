import { motion } from "framer-motion";
import {
  Eye,
  Flame,
  Heart,
  Leaf,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Star,
  Utensils,
} from "lucide-react";
import { memo, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { useI18n } from "@/i18n";
import { useCart } from "@/lib/cart";
import { formatPrice, itemPriceLabel } from "@/lib/format";
import type { Item } from "@/lib/types";
import { useWishlist } from "@/lib/wishlist";
import { cn } from "@/lib/utils";

const BADGES = ["bestseller", "spicy", "new", "vegetarian"] as const;

type ItemCardProps = {
  item: Item;
  index?: number;
  onSelect: (item: Item) => void;
  reveal?: boolean;
};

function ItemCardImpl({ item, index = 0, onSelect, reveal = true }: ItemCardProps) {
  const { t, pick, lang } = useI18n();
  const cart = useCart();
  const { isFavorite, toggleFavorite } = useWishlist();
  const [favorite, setFavorite] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setFavorite(isFavorite(item.id));
    const handleSync = () => setFavorite(isFavorite(item.id));
    window.addEventListener("taj_wishlist_change", handleSync);
    return () => window.removeEventListener("taj_wishlist_change", handleSync);
  }, [item.id, isFavorite]);

  const badge = BADGES.find((b) => item.tags?.includes(b));
  const isAvailable = item.is_available;
  const hasManyOptions =
    Boolean(item.item_variants && item.item_variants.length > 1) ||
    Boolean(
      item.option_groups &&
      item.option_groups.length > 0 &&
      item.option_groups.some((g) => g.options && g.options.length > 0),
    );

  // Compute discount percentage if compare_at_price exists
  const discountPercent = useMemo(() => {
    if (!item.compare_at_price || item.compare_at_price <= item.base_price) return null;
    return Math.round(((item.compare_at_price - item.base_price) / item.compare_at_price) * 100);
  }, [item.compare_at_price, item.base_price]);

  // Check if this item is currently in cart
  const cartLines = cart.lines.filter((l) => l.itemId === item.id);
  const totalInCart = cartLines.reduce((acc, l) => acc + l.quantity, 0);

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const added = toggleFavorite(item.id);
    setFavorite(Boolean(added));
    if (added) {
      toast.success(lang === "ar" ? "تمت الإضافة للمفضلة ❤️" : "Added to favorites ❤️");
    }
  };

  // Opens the detail popup, which owns quantity selection. The card no longer
  // carries a stepper: at rail-card widths there was no room for price, a
  // stepper and the CTA together, and editing a quantity from two different
  // places made it ambiguous which number applied.
  const openItem = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelect(item);
  };

  // Only real data is shown — never fabricate ratings or review counts.
  const displayRating = typeof item.rating === "number" && item.rating > 0 ? item.rating : null;
  const reviewCount =
    typeof item.review_count === "number" && item.review_count > 0 ? item.review_count : null;

  return (
    <motion.div
      {...(reveal
        ? {
            initial: { opacity: 0, y: 18 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, margin: "-40px" },
            transition: {
              duration: 0.38,
              delay: Math.min(index, 8) * 0.04,
              ease: [0.16, 1, 0.3, 1],
            },
          }
        : {})}
      className={cn(
        "cq-card card-cq-compact interactive-lift",
        "glass-2 specular-glow group relative flex h-full w-full flex-col justify-between overflow-hidden rounded-3xl border border-white/50 dark:border-white/15 bg-card/65 dark:bg-card/45 backdrop-blur-2xl shadow-[0_10px_30px_rgba(0,0,0,0.06),inset_0_1px_1.5px_rgba(255,255,255,0.7)] dark:shadow-[0_12px_36px_rgba(0,0,0,0.45),inset_0_1px_1.5px_rgba(255,255,255,0.12)] transition-all duration-300 hover:-translate-y-1.5 hover:shadow-[0_22px_45px_rgba(232,89,42,0.18)] hover:border-accent/50 text-start",
        !isAvailable && "opacity-80",
      )}
    >
      {/*
        Single accessible overlay button: the whole card opens the item without
        nesting interactive elements. Floating controls (favourite, eye, stepper,
        add/customize) sit above it via z-index and stop propagation.
      */}
      <button
        type="button"
        onClick={() => onSelect(item)}
        disabled={!isAvailable}
        aria-label={pick(item, "name")}
        className="absolute inset-0 z-[1] cursor-pointer rounded-3xl outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:cursor-not-allowed"
      />
      {/* Top Section: Food Photography & Overlays */}
      <div>
        <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-muted/30 select-none">
          {/* Skeleton Shimmer While Loading */}
          {!imageLoaded && !imageError && (
            <div className="absolute inset-0 animate-pulse bg-gradient-to-r from-black/5 via-black/10 to-black/5 dark:from-white/5 dark:via-white/10 dark:to-white/5" />
          )}

          {item.image_url && !imageError ? (
            <img
              src={item.image_url}
              alt={pick(item, "name")}
              loading="lazy"
              decoding="async"
              sizes="(min-width: 1280px) 18rem, (min-width: 768px) 30vw, 50vw"
              width={800}
              height={600}
              onLoad={() => setImageLoaded(true)}
              onError={() => setImageError(true)}
              className={cn(
                "absolute inset-0 block h-full w-full object-cover object-center transition-all duration-700 ease-out",
                !imageLoaded ? "opacity-0 scale-98" : "opacity-100 scale-100",
                !isAvailable ? "grayscale contrast-75" : "group-hover:scale-108",
              )}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center bg-black/5 dark:bg-white/5">
              <Utensils className="size-12 text-muted-foreground/30" />
            </div>
          )}

          {/* Vignette Shadow on Image for Contrast */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent pointer-events-none opacity-80 group-hover:opacity-70 transition-opacity" />

          {/* Floating Badges: Top-Start */}
          <div className="absolute top-3 flex flex-wrap items-center gap-1.5 start-3 z-10 pointer-events-none max-w-[calc(100%-48px)]">
            {discountPercent ? (
              <span className="flex items-center gap-0.5 rounded-full bg-gradient-to-r from-emerald-600 to-teal-600 px-2.5 py-1 text-[11px] font-black text-white shadow-[0_4px_14px_rgba(5,150,105,0.6)] border border-white/60 ring-1 ring-black/20 tracking-wider">
                <span>-{discountPercent}%</span>
              </span>
            ) : null}

            {badge ? (
              <span
                className={cn(
                  "flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black shadow-lg border backdrop-blur-md ring-1 ring-black/20 tracking-wide",
                  badge === "bestseller" &&
                    "bg-gradient-to-r from-amber-500 via-amber-600 to-orange-600 text-white border-amber-200/70 shadow-[0_4px_16px_rgba(245,158,11,0.65)]",
                  badge === "spicy" &&
                    "bg-gradient-to-r from-red-600 to-rose-600 text-white border-red-200/70 shadow-[0_4px_16px_rgba(225,29,72,0.65)]",
                  badge === "new" &&
                    "bg-gradient-to-r from-orange-500 to-accent text-white border-orange-200/70 shadow-[0_4px_16px_rgba(232,89,42,0.65)]",
                  badge === "vegetarian" &&
                    "bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-emerald-200/70 shadow-[0_4px_16px_rgba(16,185,129,0.65)]",
                )}
              >
                {badge === "bestseller" && (
                  <Flame className="size-3.5 fill-white text-white drop-shadow-xs" />
                )}
                {badge === "spicy" && (
                  <Flame className="size-3.5 fill-white text-white drop-shadow-xs" />
                )}
                {badge === "new" && <Sparkles className="size-3.5 text-white drop-shadow-xs" />}
                {badge === "vegetarian" && <Leaf className="size-3.5 text-white drop-shadow-xs" />}
                <span className="drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]">{t(badge)}</span>
              </span>
            ) : null}
          </div>

          {/* Wishlist Heart Toggle: Top-End */}
          <button
            type="button"
            onClick={handleFavoriteClick}
            aria-label={favorite ? "Remove favorite" : "Add favorite"}
            aria-pressed={favorite}
            className="glass-2 specular-glow absolute top-3 end-3 z-10 flex size-9 items-center justify-center rounded-full border border-white/60 dark:border-white/20 bg-background/60 dark:bg-card/60 shadow-md backdrop-blur-xl transition-all duration-200 hover:scale-115 active:scale-90"
          >
            <motion.div
              animate={{ scale: favorite ? [1, 1.3, 1] : 1 }}
              transition={{ duration: 0.25 }}
            >
              <Heart
                className={cn(
                  "size-4 transition-colors",
                  favorite
                    ? "fill-destructive text-destructive"
                    : "text-foreground/80 hover:text-destructive",
                )}
              />
            </motion.div>
          </button>

          {/* Desktop Quick View Eye: Bottom-End */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(item);
            }}
            aria-label={t("quickView")}
            className="glass-2 specular-glow absolute bottom-3 end-3 z-10 hidden sm:flex size-8.5 items-center justify-center rounded-full border border-white/50 dark:border-white/20 bg-background/65 dark:bg-card/65 opacity-0 shadow-md backdrop-blur-xl transition-all duration-200 hover:scale-115 active:scale-95 group-hover:opacity-100"
          >
            <Eye className="size-4 text-foreground/90" />
          </button>

          {/* Sold Out / Unavailable Overlay */}
          {!isAvailable && (
            <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/65 backdrop-blur-xs">
              <span className="glass-3 rounded-full border border-white/30 bg-destructive/85 px-4 py-1.5 text-xs font-black uppercase tracking-wider text-white shadow-xl">
                {t("unavailable")}
              </span>
            </div>
          )}
        </div>

        {/* Card Content Details */}
        <div className="pointer-events-none relative z-[2] p-4 space-y-2">
          {/*
            Prep time was removed from the card: it pushed the dish name down and
            every other row of metadata now lives on the price row below, so a
            one-item bar above the title was mostly empty space.
          */}

          {/* Dish Title */}
          <h3 className="text-base sm:text-lg font-black tracking-tight text-foreground transition-colors group-hover:text-accent line-clamp-1 leading-snug">
            {pick(item, "name")}
          </h3>

          {/* Dish Description */}
          {pick(item, "description") ? (
            <p className="card-cq-description line-clamp-2 text-xs leading-relaxed text-muted-foreground min-h-[2.5rem]">
              {pick(item, "description")}
            </p>
          ) : (
            <div className="min-h-[2.5rem]" />
          )}

          {/* Dietary Tags Chips (Halal, Keto, etc. if available) */}
          {item.dietary_tags && item.dietary_tags.length > 0 ? (
            <div className="card-cq-meta flex flex-wrap gap-1 pt-0.5">
              {item.dietary_tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-md border border-border/60 bg-muted/20 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>

      {/*
        Bottom Section: Price & CTA.

        The card is a container query context because the same component renders
        in the fixed-width "Most ordered today" rail (~224-240px) AND in the
        responsive category grid. A viewport breakpoint cannot express that: the
        rail card is narrow on a wide screen while a grid card on the same
        viewport can be much narrower still. Viewport media queries previously
        drove this row, which is why the price and the button collided in the
        rail.

        The CTA sits on its own row so it never competes with the price for
        horizontal space.
      */}
      <div className="relative z-[2] mt-auto px-3.5 pb-3.5 pt-1 sm:px-4 sm:pb-4">
        {/*
          Price row.

          Price, rating, calories and spice all share ONE line now. Previously the
          price and the chips were a flex row that stacked below 17rem of card
          width, which split the price away from its metadata on exactly the
          narrow cards where horizontal space was already the constraint.

          The price is the only element allowed to shrink; every chip is
          shrink-0, so the metadata can never be squeezed or clipped, and the
          price truncates instead. The unit captions ("Price", "kcal") are the
          first thing dropped on the narrowest cards.
        */}
        <div className="flex items-center gap-2 border-t border-border/50 pt-2.5">
          <div className="pointer-events-none flex min-w-0 shrink items-baseline gap-1.5">
            <span className="num truncate text-[15px] font-black leading-tight tracking-tight text-accent @[17rem]:text-lg">
              {itemPriceLabel(item, lang)}
            </span>
            {item.compare_at_price && item.compare_at_price > item.base_price ? (
              <span className="num shrink-0 text-[11px] text-muted-foreground line-through">
                {formatPrice(item.compare_at_price, lang)}
              </span>
            ) : null}
          </div>

          <div className="ms-auto flex min-w-0 shrink items-center gap-1.5">
            {/*
              Only real data is rendered. With no reviews yet the rating chip is
              omitted rather than showing a placeholder score.
            */}
            {displayRating != null ? (
              <span
                className="flex shrink-0 items-center gap-1 rounded-full border border-amber-500/25 bg-amber-500/10 px-2 py-1 text-[11px] leading-none"
                title={
                  reviewCount != null
                    ? `${displayRating.toFixed(1)} / 5 · ${reviewCount}`
                    : `${displayRating.toFixed(1)} / 5`
                }
              >
                <Star className="size-3 shrink-0 fill-amber-500 text-amber-500" />
                <span className="num font-black text-amber-700 dark:text-amber-400">
                  {displayRating.toFixed(1)}
                </span>
                {reviewCount != null ? (
                  <span className="num hidden text-[10px] font-bold text-muted-foreground @[15rem]:inline">
                    ({reviewCount})
                  </span>
                ) : null}
              </span>
            ) : null}

            {item.calories ? (
              <span
                className="flex shrink-0 items-center gap-1 rounded-full border border-border/60 bg-muted/25 px-2 py-1 text-[11px] leading-none text-muted-foreground"
                title={lang === "ar" ? "السعرات الحرارية" : "Calories"}
              >
                <Flame className="size-3 shrink-0 text-accent" />
                <span className="num font-black text-foreground">{item.calories}</span>
                <span className="hidden text-[10px] font-bold @[15rem]:inline">
                  {lang === "ar" ? "سعرة" : "kcal"}
                </span>
              </span>
            ) : null}

            {item.spice_level && item.spice_level > 0 ? (
              <span
                className="shrink-0 text-xs leading-none"
                title={`${lang === "ar" ? "درجة الحرارة" : "Spice level"}: ${item.spice_level}/3`}
              >
                {"🌶️".repeat(item.spice_level)}
              </span>
            ) : null}
          </div>
        </div>

        {/*
          Action row.

          The quantity stepper was removed from the card: at 224px there was not
          room for price, stepper and CTA together, and it made the price/CTA
          collision worse. Quantity is now edited in the item detail popup,
          which already owns a stepper, and the card surfaces the running total
          as a badge on the CTA instead.
        */}
        <div className="mt-2 flex flex-col items-stretch gap-2 @[17rem]:flex-row @[17rem]:items-center @[17rem]:justify-end">
          {isAvailable ? (
            <div
              className="flex shrink-0 items-center @[17rem]:ms-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {hasManyOptions ? (
                /* Customize button (items with variants or option groups) */
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(item);
                  }}
                  title={t("customize")}
                  className="tap relative flex w-full items-center justify-center gap-1.5 rounded-full border border-accent/35 bg-accent/15 px-3 py-1.5 text-xs font-black text-accent hover:bg-accent hover:text-accent-foreground dark:bg-accent/20 dark:hover:bg-accent transition-all duration-200 active:scale-95 shadow-xs whitespace-nowrap @[17rem]:w-auto"
                >
                  <SlidersHorizontal className="size-3.5 shrink-0" />
                  <span>{t("customize")}</span>
                  {totalInCart > 0 ? (
                    <span
                      className="num ms-0.5 flex size-5 items-center justify-center rounded-full bg-accent text-[10px] font-black text-accent-foreground shadow-sm"
                      aria-hidden="true"
                    >
                      {totalInCart}
                    </span>
                  ) : null}
                </button>
              ) : (
                /*
                  Add button (single-option items). Tapping opens the detail
                  popup so quantity can be chosen there, which is also where the
                  stepper lives now.
                */
                <button
                  type="button"
                  onClick={openItem}
                  title={t("add")}
                  className="tap relative flex w-full items-center justify-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-xs font-black text-accent-foreground shadow-md hover:scale-105 hover:shadow-[0_4px_16px_rgba(232,89,42,0.35)] active:scale-95 transition-all duration-200 whitespace-nowrap @[17rem]:w-auto"
                >
                  <Plus className="size-3.5 shrink-0" />
                  <span>{totalInCart > 0 ? t("editItem") : t("add")}</span>
                  {totalInCart > 0 ? (
                    <span
                      className="num ms-0.5 flex size-5 items-center justify-center rounded-full bg-accent-foreground/25 text-[10px] font-black text-accent-foreground shadow-sm"
                      aria-hidden="true"
                    >
                      {totalInCart}
                    </span>
                  ) : null}
                </button>
              )}
            </div>
          ) : (
            <span className="text-xs font-bold text-muted-foreground @[17rem]:ms-auto @[17rem]:whitespace-nowrap">
              {t("unavailable")}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

/**
 * Memoized so opening the item drawer (or any cart/wishlist change) does not
 * re-render all ~80 cards on the storefront. `item` is compared by reference:
 * menu data is immutable per query result, and the wizard/admin flows replace
 * objects wholesale rather than mutating them.
 */
export const ItemCard = memo(ItemCardImpl);
