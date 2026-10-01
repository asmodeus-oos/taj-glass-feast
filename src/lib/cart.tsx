import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";

import type { Item } from "./types";

export type OrderType = "delivery" | "pickup" | "dinein";

export type CartLine = {
  lineId: string;
  itemId: string;
  name_ar: string;
  name_en: string;
  image_url: string | null;
  unitPrice: number;
  quantity: number;
  variantId: string | null;
  variantLabelAr: string | null;
  variantLabelEn: string | null;
  optionIds: string[];
  optionLabelsAr: string[];
  optionLabelsEn: string[];
  notes: string;
};

const STORAGE_KEY = "taj.cart";
export const PROMOS: Record<string, number> = { TAJ10: 0.1, WELCOME: 0.15 };
export const DEFAULT_DELIVERY_FEE = 2500;
export const FREE_DELIVERY_THRESHOLD = 25000; // 250 EGP

function generateCartId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    try {
      return crypto.randomUUID();
    } catch {
      // Fall through to the entropy-based fallback below.
    }
  }
  // Prefer crypto entropy; never rely on Math.random alone for identifiers.
  if (typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function") {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return "cart-" + Date.now().toString(36) + "-" + Math.random().toString(36).substring(2, 9);
}

type CartValue = {
  lines: CartLine[];
  orderType: OrderType;
  setOrderType: (type: OrderType) => void;
  promo: string | null;
  promoDiscount: number | null;
  applyPromo: (code: string, discountAmount?: number) => boolean;
  clearPromo: () => void;
  addLine: (line: Omit<CartLine, "lineId">) => void;
  updateLine: (lineId: string, patch: Partial<CartLine>) => void;
  removeLine: (lineId: string) => void;
  lastRemovedLine: CartLine | null;
  undoRemove: () => void;
  clear: () => void;
  count: number;
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  freeDeliveryThreshold: number;
  freeDeliveryRemaining: number;
  freeDeliveryProgress: number;
  isFreeDelivery: boolean;
};

const CartContext = createContext<CartValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  const [orderType, setOrderType] = useState<OrderType>("delivery");
  const [promo, setPromo] = useState<string | null>(null);
  const [customDiscount, setCustomDiscount] = useState<number | null>(null);
  const [lastRemovedLine, setLastRemovedLine] = useState<CartLine | null>(null);
  const undoTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      setLines(parsed.lines ?? []);
      setOrderType(parsed.orderType ?? "delivery");
      setPromo(parsed.promo ?? null);
      if (typeof parsed.customDiscount === "number") {
        setCustomDiscount(parsed.customDiscount);
      }
    } catch {
      /* ignore corrupt cart */
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ lines, orderType, promo, customDiscount }),
    );
  }, [lines, orderType, promo, customDiscount]);

  // Clear the pending undo timer if the provider unmounts.
  useEffect(
    () => () => {
      if (undoTimer.current) clearTimeout(undoTimer.current);
    },
    [],
  );

  const value = useMemo<CartValue>(() => {
    const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
    const rate = promo ? (PROMOS[promo] ?? 0) : 0;
    const discount =
      customDiscount !== null && customDiscount !== undefined
        ? Math.min(subtotal, customDiscount)
        : Math.round(subtotal * rate);

    const isFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;
    const deliveryFee =
      orderType === "delivery" && lines.length > 0 && !isFreeDelivery ? DEFAULT_DELIVERY_FEE : 0;

    const freeDeliveryRemaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
    const freeDeliveryProgress = Math.min(
      100,
      Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100),
    );

    return {
      lines,
      orderType,
      setOrderType,
      promo,
      promoDiscount: customDiscount,
      applyPromo: (code: string, discountAmount?: number) => {
        const key = code.trim().toUpperCase();
        setPromo(key);
        if (typeof discountAmount === "number") {
          setCustomDiscount(discountAmount);
        } else if (PROMOS[key]) {
          setCustomDiscount(null);
        }
        return true;
      },
      clearPromo: () => {
        setPromo(null);
        setCustomDiscount(null);
      },
      addLine: (line) =>
        setLines((prev) => {
          const signature = (l: Omit<CartLine, "lineId">) =>
            `${l.itemId}|${l.variantId}|${[...l.optionIds].sort().join(",")}|${l.notes}`;
          const existing = prev.find((l) => signature(l) === signature(line));
          if (existing) {
            return prev.map((l) =>
              l.lineId === existing.lineId ? { ...l, quantity: l.quantity + line.quantity } : l,
            );
          }
          return [...prev, { ...line, lineId: generateCartId() }];
        }),
      updateLine: (lineId, patch) =>
        setLines((prev) => prev.map((l) => (l.lineId === lineId ? { ...l, ...patch } : l))),
      removeLine: (lineId) => {
        const target = lines.find((l) => l.lineId === lineId);
        if (target) {
          setLastRemovedLine(target);
          // The undo affordance is session-only: expire it so a stale entry
          // never resurfaces after a refresh or a later cart change.
          if (undoTimer.current) clearTimeout(undoTimer.current);
          undoTimer.current = setTimeout(() => setLastRemovedLine(null), 8000);
        }
        setLines((prev) => prev.filter((l) => l.lineId !== lineId));
      },
      lastRemovedLine,
      undoRemove: () => {
        if (undoTimer.current) clearTimeout(undoTimer.current);
        if (lastRemovedLine) {
          setLines((prev) => [...prev, lastRemovedLine]);
          setLastRemovedLine(null);
        }
      },
      clear: () => {
        setLines([]);
        setPromo(null);
        setCustomDiscount(null);
      },
      count: lines.reduce((sum, l) => sum + l.quantity, 0),
      subtotal,
      discount,
      deliveryFee,
      total: Math.max(0, subtotal - discount) + deliveryFee,
      freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
      freeDeliveryRemaining,
      freeDeliveryProgress,
      isFreeDelivery,
    };
  }, [lines, orderType, promo, customDiscount, lastRemovedLine]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}

/** Computes the unit price of a configured item. */
export function configuredUnitPrice(
  item: Item,
  variantId: string | null,
  optionIds: string[],
): number {
  const variant = (item.item_variants ?? []).find((v) => v.id === variantId);
  const optionDelta = (item.option_groups ?? [])
    .flatMap((g) => g.options ?? [])
    .filter((o) => optionIds.includes(o.id))
    .reduce((sum, o) => sum + (o.price_delta || 0), 0);
  return (item.base_price || 0) + (variant?.price_delta ?? 0) + optionDelta;
}
