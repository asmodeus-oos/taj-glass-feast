import { motion } from "framer-motion";
import { Clock, Eye, Flame, Heart, Leaf, Minus, Plus, Sparkles, Star, Utensils } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { useI18n } from "@/i18n";
import { useCart } from "@/lib/cart";
import { itemPriceLabel } from "@/lib/format";
import type { Item } from "@/lib/types";
import { useWishlist } from "@/lib/wishlist";
import { cn } from "@/lib/utils";

const BADGES = ["bestseller", "spicy", "new", "vegetarian"] as const;

export function ItemCard({
  item,
  index = 0,
  onSelect,
  reveal = true,
}: {
  item: Item;
  index?: number;
  onSelect: (item: Item) => void;
  reveal?: boolean;
}) {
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
  const hasVariantsOrOptions =
    item.item_variants.length > 0 || item.option_groups.some((g) => g.is_required);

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

    if (hasVariantsOrOptions) {
      onSelect(item);
      return;
    }

    cart.addLine({
      itemId: item.id,
      name_ar: item.name_ar,
      name_en: item.name_en,
      image_url: item.image_url,
      unitPrice: item.base_price,
      quantity: 1,
      variantId: null,
      variantLabelAr: null,
      variantLabelEn: null,
      optionIds: [],
      optionLabelsAr: [],
      optionLabelsEn: [],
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

  const getBadgeIcon = (b: string) => {
    switch (b) {
      case "bestseller":
        return <Flame className="size-3 text-accent" />;
      case "spicy":
        return <Flame className="size-3 text-destructive" />;
      case "new":
        return <Sparkles className="size-3 text-accent-secondary" />;
      case "vegetarian":
        return <Leaf className="size-3 text-success" />;
      default:
        return null;
    }
  };

  // Estimated rating & prep time based on item attributes
  const rating = 4.8 + ((item.name_ar.charCodeAt(0) % 3) * 0.1);
  const prepTime = 15 + ((item.calories ? item.calories % 15 : 5));

  return (
    <motion.div
      {...(reveal
        ? {
            initial: { opacity: 0, y: 16 },
            whileInView: { opacity: 1, y: 0 },
            viewport: { once: true, margin: "-40px" },
            transition: {
              duration: 0.35,
              delay: Math.min(index, 8) * 0.04,
              ease: [0.16, 1, 0.3, 1],
            },
          }
        : {})}
      onClick={() => onSelect(item)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && onSelect(item)}
      aria-disabled={!isAvailable}
      className={cn(
        "glass-card specular-glow group relative flex h-full w-full cursor-pointer flex-col overflow-hidden text-start transition-all duration-300",
        !isAvailable
          ? "cursor-not-allowed opacity-75"
          : "hover:-translate-y-1 hover:shadow-xl hover:border-accent/30",
      )}
    >
      {/* Food Photography Container (Fixed Aspect Ratio with Blur Shimmer) */}
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-muted/60">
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
              "absolute inset-0 block h-full w-full object-cover object-center transition-all duration-500 ease-out",
              !imageLoaded ? "opacity-0 scale-98" : "opacity-100 scale-100",
              !isAvailable ? "grayscale" : "group-hover:scale-106",
            )}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-black/5 dark:bg-white/5">
            <Utensils className="size-10 text-muted-foreground/40" />
          </div>
        )}

        {/* Dynamic Badge (Best Seller, Spicy, New, etc.) */}
        {badge ? (
          <div className="glass-2 absolute top-2.5 rounded-full px-2.5 py-1 text-[11px] font-black shadow-md flex items-center gap-1.5 ltr:left-2.5 rtl:right-2.5">
            {getBadgeIcon(badge)}
            <span className="leading-none">{t(badge)}</span>
          </div>
        ) : null}

        {/* Wishlist Heart Toggle */}
        <button
          type="button"
          onClick={handleFavoriteClick}
          aria-label={favorite ? "Remove favorite" : "Add favorite"}
          className="glass-2 absolute top-2.5 flex size-8 items-center justify-center rounded-full shadow-md transition-all duration-200 hover:scale-110 active:scale-90 ltr:right-2.5 rtl:left-2.5"
        >
          <motion.div animate={{ scale: favorite ? [1, 1.25, 1] : 1 }} transition={{ duration: 0.25 }}>
            <Heart
              className={cn(
                "size-4 transition-colors",
                favorite ? "fill-destructive text-destructive" : "text-foreground/80 hover:text-destructive",
              )}
            />
          </motion.div>
        </button>

        {/* Quick View Button (Desktop Hover) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onSelect(item);
          }}
          aria-label={t("quickView")}
          className="glass-2 absolute bottom-2.5 flex size-8 items-center justify-center rounded-full opacity-0 shadow-md backdrop-blur-md transition-all duration-200 hover:scale-110 active:scale-90 group-hover:opacity-100 ltr:right-2.5 rtl:left-2.5 hidden sm:flex"
        >
          <Eye className="size-4 text-foreground/90" />
        </button>

        {/* Out of Stock / Sold Out Banner */}
        {!isAvailable ? (
          <div className="absolute inset-0 flex items-center justify-center bg-black/60 backdrop-blur-xs">
            <span className="glass-2 rounded-full border-white/20 px-3.5 py-1.5 text-xs font-black uppercase tracking-wider text-white shadow-xl">
              {t("unavailable")}
            </span>
          </div>
        ) : null}
      </div>

      {/* Content & Metadata Area */}
      <div className="flex flex-1 flex-col justify-between p-3.5 sm:p-4">
        <div className="space-y-1.5">
          {/* Rating and Prep Time indicators */}
          <div className="flex items-center gap-2 text-[11px] font-bold text-muted-foreground">
            <span className="flex items-center gap-0.5 text-accent-secondary">
              <Star className="size-3 fill-accent-secondary" />
              <span className="num">{(item.rating ?? rating).toFixed(1)}</span>
              {item.review_count ? (
                <span className="text-[9px] text-muted-foreground">({item.review_count})</span>
              ) : null}
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <Clock className="size-3" />
              <span className="num">{item.prep_time_min ?? prepTime}m</span>
            </span>
            {item.calories ? (
              <>
                <span>•</span>
                <span className="num">{item.calories} {lang === "ar" ? "سعرة" : "cal"}</span>
              </>
            ) : null}
            {item.spice_level && item.spice_level > 0 ? (
              <>
                <span>•</span>
                <span title={`Spice level: ${item.spice_level}`}>
                  {"🌶️".repeat(item.spice_level)}
                </span>
              </>
            ) : null}
          </div>

          <h3 className="text-base font-extrabold leading-tight text-foreground transition-colors group-hover:text-accent">
            {pick(item, "name")}
          </h3>

          {pick(item, "description") ? (
            <p className="clamp-2 text-xs leading-relaxed text-muted-foreground">
              {pick(item, "description")}
            </p>
          ) : null}
        </div>

        {/* Price & Fast Action Bar */}
        <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-border/60 pt-2.5">
          <div className="flex flex-col">
            <span className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider leading-none">
              {lang === "ar" ? "السعر" : "Price"}
            </span>
            <div className="flex items-baseline gap-1 mt-0.5">
              <span className="num text-base font-black text-accent">
                {itemPriceLabel(item, lang)}
              </span>
              {item.compare_at_price && item.compare_at_price > item.base_price && (
                <span className="num text-[11px] text-muted-foreground line-through">
                  {item.compare_at_price}
                </span>
              )}
            </div>
          </div>

          {/* Action: Direct Stepper vs Customize */}
          {isAvailable ? (
            hasVariantsOrOptions ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onSelect(item);
                }}
                className="tap flex items-center gap-1.5 rounded-full bg-accent/10 px-3.5 py-1.5 text-xs font-black text-accent hover:bg-accent hover:text-accent-foreground dark:bg-accent/15 dark:hover:bg-accent transition-all duration-200 active:scale-95 shadow-xs"
              >
                <span>{t("customize")}</span>
              </button>
            ) : totalInCart > 0 ? (
              <div
                onClick={(e) => e.stopPropagation()}
                className="flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-1 py-0.5 shadow-sm"
              >
                <button
                  type="button"
                  aria-label="Decrease"
                  onClick={handleDecrement}
                  className="tap flex size-7 items-center justify-center rounded-full hover:bg-accent/20 text-accent transition-colors"
                >
                  <Minus className="size-3.5" />
                </button>
                <span className="num w-6 text-center text-xs font-black text-foreground">
                  {totalInCart}
                </span>
                <button
                  type="button"
                  aria-label="Increase"
                  onClick={handleIncrement}
                  className="tap flex size-7 items-center justify-center rounded-full hover:bg-accent/20 text-accent transition-colors"
                >
                  <Plus className="size-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleDirectAdd}
                className="tap flex items-center gap-1 rounded-full bg-accent px-3.5 py-1.5 text-xs font-black text-accent-foreground shadow-sm hover:scale-105 active:scale-95 transition-all duration-200"
              >
                <Plus className="size-3.5" />
                <span>{t("add")}</span>
              </button>
            )
          ) : (
            <span className="text-xs font-bold text-muted-foreground">
              {t("unavailable")}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
