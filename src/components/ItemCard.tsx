import { motion } from "framer-motion";
import {
  Clock,
  Eye,
  Flame,
  Heart,
  Leaf,
  Minus,
  Plus,
  SlidersHorizontal,
  Sparkles,
  Star,
  Utensils,
} from "lucide-react";
import { memo, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { useI18n } from "@/i18n";
import { configuredUnitPrice, useCart } from "@/lib/cart";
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

  const handleDirectAdd = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!isAvailable) return;

    // Pick default variant if any
    const defaultVariant =
      item.item_variants?.find((v) => v.is_default)?.id ?? item.item_variants?.[0]?.id ?? null;
    const variantObj = item.item_variants?.find((v) => v.id === defaultVariant) ?? null;

    // Pick default options for required groups
    const defaultOptionIds: string[] = [];
    const defaultOptionLabelsAr: string[] = [];
    const defaultOptionLabelsEn: string[] = [];

    let cannotAutoAdd = false;
    for (const group of item.option_groups ?? []) {
      if (group.is_required) {
        const defOption = group.options?.find((o: any) => o.is_default) ?? group.options?.[0];
        if (!defOption) {
          cannotAutoAdd = true;
          break;
        }
        defaultOptionIds.push(defOption.id);
        defaultOptionLabelsAr.push(defOption.name_ar);
        defaultOptionLabelsEn.push(defOption.name_en);
      }
    }

    if (cannotAutoAdd) {
      onSelect(item);
      return;
    }

    const unitPrice = configuredUnitPrice(item, defaultVariant, defaultOptionIds);

    cart.addLine({
      itemId: item.id,
      name_ar: item.name_ar,
      name_en: item.name_en,
      image_url: item.image_url,
      unitPrice,
      quantity: 1,
      variantId: defaultVariant,
      variantLabelAr: variantObj?.name_ar ?? null,
      variantLabelEn: variantObj?.name_en ?? null,
      optionIds: defaultOptionIds,
      optionLabelsAr: defaultOptionLabelsAr,
      optionLabelsEn: defaultOptionLabelsEn,
      notes: "",
    });
    toast.success(t("addedToCart"));
  };

  const handleIncrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (cartLines[0]) {
      cart.updateLine(cartLines[0].lineId, { quantity: cartLines[0].quantity + 1 });
    } else {
      handleDirectAdd(e);
    }
  };

  const handleDecrement = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!cartLines[0]) return;
    if (cartLines[0].quantity > 1) {
      cart.updateLine(cartLines[0].lineId, { quantity: cartLines[0].quantity - 1 });
    } else {
      cart.removeLine(cartLines[0].lineId);
    }
  };

  // Only real data is shown — never fabricate ratings, review counts or prep times.
  const displayRating = typeof item.rating === "number" && item.rating > 0 ? item.rating : null;
  const reviewCount =
    typeof item.review_count === "number" && item.review_count > 0 ? item.review_count : null;
  const displayPrepTime = item.prep_time_min ?? null;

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
        "@container",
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
          {/* Micro-Details Pill Bar */}
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-muted-foreground">
            {/* Rating — only shown when real review data exists */}
            {displayRating != null ? (
              <span className="flex items-center gap-1 rounded-md bg-amber-500/10 px-1.5 py-0.5 text-amber-700 dark:text-amber-400">
                <Star className="size-3 fill-amber-500 text-amber-500" />
                <span className="num font-black">{displayRating.toFixed(1)}</span>
                {reviewCount != null ? (
                  <span className="text-[10px] text-muted-foreground/80">({reviewCount})</span>
                ) : null}
              </span>
            ) : null}

            {/* Prep Time */}
            {displayPrepTime != null ? (
              <span className="flex items-center gap-1">
                <Clock className="size-3 text-accent" />
                <span className="num">
                  {displayPrepTime} {lang === "ar" ? "د" : "min"}
                </span>
              </span>
            ) : null}

            {/* Calories / Nutrition */}
            {item.calories ? (
              <span className="flex items-center gap-1">
                <span>•</span>
                <span className="num">
                  {item.calories} {lang === "ar" ? "سعرة" : "kcal"}
                </span>
              </span>
            ) : null}

            {/* Spice Level */}
            {item.spice_level && item.spice_level > 0 ? (
              <span
                className="flex items-center gap-0.5 text-xs"
                title={`Spice level: ${item.spice_level}/3`}
              >
                <span>•</span>
                <span>{"🌶️".repeat(item.spice_level)}</span>
              </span>
            ) : null}
          </div>

          {/* Dish Title */}
          <h3 className="text-base sm:text-lg font-black tracking-tight text-foreground transition-colors group-hover:text-accent line-clamp-1 leading-snug">
            {pick(item, "name")}
          </h3>

          {/* Dish Description */}
          {pick(item, "description") ? (
            <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground min-h-[2.5rem]">
              {pick(item, "description")}
            </p>
          ) : (
            <div className="min-h-[2.5rem]" />
          )}

          {/* Dietary Tags Chips (Halal, Keto, etc. if available) */}
          {item.dietary_tags && item.dietary_tags.length > 0 ? (
            <div className="flex flex-wrap gap-1 pt-0.5">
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

        Narrow cards stack price over CTA; from 17rem up they sit side by side.
      */}
      <div className="relative z-[2] mt-auto px-3.5 pb-3.5 pt-1 sm:px-4 sm:pb-4">
        <div className="flex flex-col items-stretch gap-2 border-t border-border/50 pt-2.5 @[17rem]:flex-row @[17rem]:items-center @[17rem]:justify-between @[17rem]:gap-3">
          {/* Price Container (clicks fall through to the card overlay) */}
          <div className="pointer-events-none flex min-w-0 flex-col">
            <span className="truncate text-[10px] font-black uppercase tracking-wider text-muted-foreground">
              {lang === "ar" ? "السعر" : "Price"}
            </span>
            <div className="mt-0.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
              <span className="num text-[15px] font-black leading-tight tracking-tight text-accent @[17rem]:text-lg">
                {itemPriceLabel(item, lang)}
              </span>
              {item.compare_at_price && item.compare_at_price > item.base_price ? (
                <span className="num text-[11px] text-muted-foreground line-through">
                  {formatPrice(item.compare_at_price, lang)}
                </span>
              ) : null}
            </div>
          </div>

          {/* Fast Action CTA - Strictly One Mutually Exclusive Action */}
          {isAvailable ? (
            <div
              className="flex shrink-0 items-center @[17rem]:ms-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {totalInCart > 0 ? (
                /* Stepper when item is in cart */
                <div className="flex w-full items-center justify-between gap-1 rounded-full border border-accent/40 bg-accent/15 px-1 py-0.5 shadow-sm backdrop-blur-md @[17rem]:w-auto @[17rem]:justify-center">
                  <button
                    type="button"
                    aria-label="Decrease"
                    onClick={handleDecrement}
                    className="tap flex size-7 items-center justify-center rounded-full hover:bg-accent/25 text-accent transition-colors active:scale-90"
                  >
                    <Minus className="size-3.5" />
                  </button>
                  <span className="num w-6 text-center text-xs font-black text-foreground @[17rem]:w-7">
                    {totalInCart}
                  </span>
                  <button
                    type="button"
                    aria-label="Increase"
                    onClick={handleIncrement}
                    className="tap flex size-7 items-center justify-center rounded-full hover:bg-accent/25 text-accent transition-colors active:scale-90"
                  >
                    <Plus className="size-3.5" />
                  </button>
                </div>
              ) : hasManyOptions ? (
                /* Customize Button (ONLY button shown when product has multiple options or variants) */
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelect(item);
                  }}
                  title={t("customize")}
                  aria-label={t("customize")}
                  className="tap flex w-full items-center justify-center gap-1.5 rounded-full border border-accent/35 bg-accent/15 px-3 py-1.5 text-xs font-black text-accent hover:bg-accent hover:text-accent-foreground dark:bg-accent/20 dark:hover:bg-accent transition-all duration-200 active:scale-95 shadow-xs whitespace-nowrap @[17rem]:w-auto"
                >
                  <SlidersHorizontal className="size-3.5 shrink-0" />
                  <span>{t("customize")}</span>
                </button>
              ) : (
                /* Add Button (ONLY button shown when product has single option) */
                <button
                  type="button"
                  onClick={handleDirectAdd}
                  title={t("add")}
                  aria-label={t("add")}
                  className="tap flex w-full items-center justify-center gap-1.5 rounded-full bg-accent px-3 py-1.5 text-xs font-black text-accent-foreground shadow-md hover:scale-105 hover:shadow-[0_4px_16px_rgba(232,89,42,0.35)] active:scale-95 transition-all duration-200 whitespace-nowrap @[17rem]:w-auto"
                >
                  <Plus className="size-3.5 shrink-0" />
                  <span>{t("add")}</span>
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
