import { createContext, useContext, useMemo, useState } from "react";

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

  const value = useMemo<StorefrontValue>(
    () => ({
      branchSlug,
      activeItem,
      editing,
      openItem: (item) => {
        setEditing(null);
        setActiveItem(item);
        setSearchOpen(false);
      },
      openEdit: (item, line) => {
        setEditing({ item, line });
        setActiveItem(item);
      },
      closeItem: () => {
        setActiveItem(null);
        setEditing(null);
      },
      searchOpen,
      setSearchOpen,
      cartDrawerOpen,
      setCartDrawerOpen,
    }),
    [activeItem, branchSlug, editing, searchOpen, cartDrawerOpen],
  );

  return <StorefrontContext.Provider value={value}>{children}</StorefrontContext.Provider>;
}

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) throw new Error("useStorefront must be used inside StorefrontProvider");
  return ctx;
}
