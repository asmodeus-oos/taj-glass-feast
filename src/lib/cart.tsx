import { createContext, useContext, useEffect, useMemo, useState } from "react";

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

type CartValue = {
  lines: CartLine[];
  orderType: OrderType;
  setOrderType: (type: OrderType) => void;
  promo: string | null;
  applyPromo: (code: string) => boolean;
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
  const [lastRemovedLine, setLastRemovedLine] = useState<CartLine | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw);
      setLines(parsed.lines ?? []);
      setOrderType(parsed.orderType ?? "delivery");
      setPromo(parsed.promo ?? null);
    } catch {
      /* ignore corrupt cart */
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ lines, orderType, promo }));
  }, [lines, orderType, promo]);

  const value = useMemo<CartValue>(() => {
    const subtotal = lines.reduce((sum, l) => sum + l.unitPrice * l.quantity, 0);
    const rate = promo ? PROMOS[promo] ?? 0 : 0;
    const discount = Math.round(subtotal * rate);
    const isFreeDelivery = subtotal >= FREE_DELIVERY_THRESHOLD;
    const deliveryFee =
      orderType === "delivery" && lines.length > 0 && !isFreeDelivery
        ? DEFAULT_DELIVERY_FEE
        : 0;

    const freeDeliveryRemaining = Math.max(0, FREE_DELIVERY_THRESHOLD - subtotal);
    const freeDeliveryProgress = Math.min(100, Math.round((subtotal / FREE_DELIVERY_THRESHOLD) * 100));

    return {
      lines,
      orderType,
      setOrderType,
      promo,
      applyPromo: (code) => {
        const key = code.trim().toUpperCase();
        if (!PROMOS[key]) return false;
        setPromo(key);
        return true;
      },
      clearPromo: () => setPromo(null),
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
          return [...prev, { ...line, lineId: crypto.randomUUID() }];
        }),
      updateLine: (lineId, patch) =>
        setLines((prev) => prev.map((l) => (l.lineId === lineId ? { ...l, ...patch } : l))),
      removeLine: (lineId) => {
        const target = lines.find((l) => l.lineId === lineId);
        if (target) setLastRemovedLine(target);
        setLines((prev) => prev.filter((l) => l.lineId !== lineId));
      },
      lastRemovedLine,
      undoRemove: () => {
        if (lastRemovedLine) {
          setLines((prev) => [...prev, lastRemovedLine]);
          setLastRemovedLine(null);
        }
      },
      clear: () => setLines([]),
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
  }, [lines, orderType, promo, lastRemovedLine]);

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
