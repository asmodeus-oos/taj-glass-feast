import { useEffect, useState } from "react";

const STORAGE_KEY = "taj_wishlist_ids";

function readStorage(): string[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
  } catch {
    return [];
  }
}

export function useWishlist() {
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    setFavorites(readStorage());
    const onSync = () => setFavorites(readStorage());
    window.addEventListener("taj_wishlist_change", onSync);
    return () => window.removeEventListener("taj_wishlist_change", onSync);
  }, []);

  const toggleFavorite = (itemId: string): boolean => {
    if (typeof window === "undefined") return false;
    const current = readStorage();
    const exists = current.includes(itemId);
    const next = exists ? current.filter((id) => id !== itemId) : [...current, itemId];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event("taj_wishlist_change"));
    setFavorites(next);
    return !exists;
  };

  const isFavorite = (itemId: string): boolean => {
    return favorites.includes(itemId);
  };

  return { favorites, toggleFavorite, isFavorite };
}
