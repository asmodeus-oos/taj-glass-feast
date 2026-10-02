import { createContext, useCallback, useContext, useMemo, useState } from "react";

import type { CartLine } from "@/lib/cart";
import type { Item } from "@/lib/types";

type Editing = { item: Item; line: CartLine } | null;

type StorefrontValue = {
  branchSlug: string;
  activeItem: Item | null;
  editing: Editing;
  openItem: (item: Item) => void;
  openEdit: (item: Item, line: CartLine) => void;
  closeItem: () => void;
  searchOpen: boolean;
  setSearchOpen: (open: boolean) => void;
  cartDrawerOpen: boolean;
  setCartDrawerOpen: (open: boolean) => void;
};

const StorefrontContext = createContext<StorefrontValue | null>(null);

export function StorefrontProvider({
  branchSlug,
  children,
}: {
  branchSlug: string;
  children: React.ReactNode;
}) {
  const [activeItem, setActiveItem] = useState<Item | null>(null);
  const [editing, setEditing] = useState<Editing>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);

  // Stable callbacks: these are passed to every ItemCard, so re-creating them
  // on each render would defeat memoization on the card grid.
  const openItem = useCallback((item: Item) => {
    setEditing(null);
    setActiveItem(item);
    setSearchOpen(false);
  }, []);

  const openEdit = useCallback((item: Item, line: CartLine) => {
    setEditing({ item, line });
    setActiveItem(item);
  }, []);

  const closeItem = useCallback(() => {
    setActiveItem(null);
    setEditing(null);
  }, []);

  const value = useMemo<StorefrontValue>(
    () => ({
      branchSlug,
      activeItem,
      editing,
      openItem,
      openEdit,
      closeItem,
      searchOpen,
      setSearchOpen,
      cartDrawerOpen,
      setCartDrawerOpen,
    }),
    [branchSlug, activeItem, editing, openItem, openEdit, closeItem, searchOpen, cartDrawerOpen],
  );

  return <StorefrontContext.Provider value={value}>{children}</StorefrontContext.Provider>;
}

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) throw new Error("useStorefront must be used inside StorefrontProvider");
  return ctx;
}
