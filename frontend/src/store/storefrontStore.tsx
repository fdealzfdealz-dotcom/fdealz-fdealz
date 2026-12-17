"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { wishlistService } from "@/services/wishlistService";
import type { ProductDetail } from "@/types";
import { AuthContext } from "./authStore";

export interface CartLineItem {
  productId: string;
  variantId: string;
  sku: string;
  name: string;
  slug: string;
  variantName: string;
  price: number;
  imageUrl: string | null;
  quantity: number;
}

export interface StorefrontProductSummary {
  id: string;
  name: string;
  slug: string;
  basePrice: string;
  compareAtPrice: string | null;
  imageUrl: string | null;
  brandName: string | null;
}

interface StorefrontContextValue {
  cart: CartLineItem[];
  wishlist: StorefrontProductSummary[];
  recentlyViewed: StorefrontProductSummary[];
  cartCount: number;
  wishlistCount: number;
  compareIds: string[];
  addToCart: (item: CartLineItem) => void;
  removeFromCart: (variantId: string) => void;
  updateCartQuantity: (variantId: string, quantity: number) => void;
  setCartItems: (items: CartLineItem[]) => void;
  toggleWishlist: (product: StorefrontProductSummary) => void;
  setWishlistItems: (items: StorefrontProductSummary[]) => void;
  isInWishlist: (productId: string) => boolean;
  toggleCompare: (productId: string) => void;
  isInCompare: (productId: string) => boolean;
  clearCompare: () => void;
  recordRecentlyViewed: (product: ProductDetail) => void;
}

const StorefrontContext = createContext<StorefrontContextValue | undefined>(
  undefined
);

const CART_KEY = "ee_cart";
const WISHLIST_KEY = "ee_wishlist";
const RECENT_KEY = "ee_recent";
const COMPARE_KEY = "ee_compare";

export function StorefrontProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartLineItem[]>([]);
  const [wishlist, setWishlist] = useState<StorefrontProductSummary[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<StorefrontProductSummary[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  // The wishlist belongs to an account: guests have none and cannot add
  const auth = useContext(AuthContext);
  const signedIn = Boolean(auth?.isAuthenticated);
  const authLoading = auth?.isLoading ?? true;
  const userId = auth?.user?.id ?? null;

  useEffect(() => {
    try {
      const c = localStorage.getItem(CART_KEY);
      const w = localStorage.getItem(WISHLIST_KEY);
      const r = localStorage.getItem(RECENT_KEY);
      const cmp = localStorage.getItem(COMPARE_KEY);
      if (c) setCart(JSON.parse(c) as CartLineItem[]);
      if (w) setWishlist(JSON.parse(w) as StorefrontProductSummary[]);
      if (r) setRecentlyViewed(JSON.parse(r) as StorefrontProductSummary[]);
      if (cmp) setCompareIds(JSON.parse(cmp) as string[]);
    } catch {
      // Ignore storage errors
    }
  }, []);

  const addToCart = useCallback((item: CartLineItem) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.variantId === item.variantId);
      const next = existing
        ? prev.map((i) =>
            i.variantId === item.variantId
              ? { ...i, quantity: i.quantity + item.quantity }
              : i
          )
        : [...prev, item];
      localStorage.setItem(CART_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const removeFromCart = useCallback((variantId: string) => {
    setCart((prev) => {
      const next = prev.filter((i) => i.variantId !== variantId);
      localStorage.setItem(CART_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const updateCartQuantity = useCallback((variantId: string, quantity: number) => {
    setCart((prev) => {
      const next =
        quantity <= 0
          ? prev.filter((i) => i.variantId !== variantId)
          : prev.map((i) =>
              i.variantId === variantId ? { ...i, quantity } : i
            );
      localStorage.setItem(CART_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const setCartItems = useCallback((items: CartLineItem[]) => {
    setCart(items);
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const toggleWishlist = useCallback(
    (product: StorefrontProductSummary) => {
      if (!signedIn) return; // the heart sends guests to sign in
      const exists = wishlist.some((p) => p.id === product.id);
      const next = exists
        ? wishlist.filter((p) => p.id !== product.id)
        : [product, ...wishlist];
      setWishlist(next);
      try {
        localStorage.setItem(WISHLIST_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      // Keep the account's wishlist on the server in step
      const sync = exists
        ? wishlistService.getWishlist().then((res) => {
            const item = res.data?.items.find((i) => i.productId === product.id);
            return item ? wishlistService.removeItem(item.id) : undefined;
          })
        : wishlistService.addItem(product.id);
      sync.catch(() => {});
    },
    [signedIn, wishlist]
  );

  // Signed in: show the account's wishlist; signed out: none
  useEffect(() => {
    if (authLoading) return;
    if (!signedIn) {
      setWishlist([]);
      try {
        localStorage.removeItem(WISHLIST_KEY);
      } catch {
        // Ignore storage errors
      }
      return;
    }
    let cancelled = false;
    wishlistService
      .getWishlist()
      .then((res) => {
        if (cancelled || !res.data) return;
        const items = res.data.items.map((item) => ({
          id: item.product.id,
          name: item.product.name,
          slug: item.product.slug,
          basePrice: item.product.basePrice,
          compareAtPrice: null,
          imageUrl: item.product.images[0]?.url ?? null,
          brandName: item.product.brand?.name ?? null,
        }));
        setWishlist(items);
        try {
          localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
        } catch {
          // Ignore storage errors
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [authLoading, signedIn, userId]);

  const isInWishlist = useCallback(
    (productId: string) => signedIn && wishlist.some((p) => p.id === productId),
    [signedIn, wishlist]
  );

  const recordRecentlyViewed = useCallback((product: ProductDetail) => {
    const summary: StorefrontProductSummary = {
      id: product.id,
      name: product.name,
      slug: product.slug,
      basePrice: product.basePrice,
      compareAtPrice: product.compareAtPrice,
      imageUrl: product.images[0]?.url ?? null,
      brandName: product.brand?.name ?? null,
    };
    setRecentlyViewed((prev) => {
      const filtered = prev.filter((p) => p.id !== product.id);
      const next = [summary, ...filtered].slice(0, 8);
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const toggleCompare = useCallback((productId: string) => {
    setCompareIds((prev) => {
      const exists = prev.includes(productId);
      const next = exists
        ? prev.filter((id) => id !== productId)
        : [...prev, productId].slice(0, 4);
      localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
      return next;
    });
  }, []);

  const isInCompare = useCallback(
    (productId: string) => compareIds.includes(productId),
    [compareIds]
  );

  const setWishlistItems = useCallback((items: StorefrontProductSummary[]) => {
    setWishlist(items);
    try {
      localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    localStorage.removeItem(COMPARE_KEY);
  }, []);

  const value = useMemo<StorefrontContextValue>(
    () => ({
      cart,
      wishlist: signedIn ? wishlist : [],
      recentlyViewed,
      cartCount: cart.reduce((acc, item) => acc + item.quantity, 0),
      wishlistCount: signedIn ? wishlist.length : 0,
      compareIds,
      addToCart,
      removeFromCart,
      updateCartQuantity,
      setCartItems,
      toggleWishlist,
      setWishlistItems,
      isInWishlist,
      toggleCompare,
      isInCompare,
      clearCompare,
      recordRecentlyViewed,
    }),
    [
      cart,
      signedIn,
      wishlist,
      recentlyViewed,
      compareIds,
      addToCart,
      removeFromCart,
      updateCartQuantity,
      setCartItems,
      toggleWishlist,
      setWishlistItems,
      isInWishlist,
      toggleCompare,
      isInCompare,
      clearCompare,
      recordRecentlyViewed,
    ]
  );

  return (
    <StorefrontContext.Provider value={value}>
      {children}
    </StorefrontContext.Provider>
  );
}

export function useStorefront() {
  const ctx = useContext(StorefrontContext);
  if (!ctx) {
    throw new Error("useStorefront must be used within a StorefrontProvider");
  }
  return ctx;
}
