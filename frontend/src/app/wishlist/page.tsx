"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Container } from "@/components";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHero } from "@/components/ui/PageHero";
import { CardGridSkeleton } from "@/components/ui/Skeletons";
import { useAuth } from "@/hooks";
import { ApiClientError, cartService, wishlistService } from "@/services";
import type { BackendWishlistItem } from "@/services/wishlistService";
import { useStorefront, type StorefrontProductSummary } from "@/store";
import { formatINR } from "@/utils";
import { toCartLineItems } from "@/utils/cart";

function toWishlistSummaries(
  backendItems: BackendWishlistItem[]
): StorefrontProductSummary[] {
  return backendItems.map((item) => ({
    id: item.product.id,
    name: item.product.name,
    slug: item.product.slug,
    basePrice: item.product.basePrice,
    compareAtPrice: null,
    imageUrl: item.product.images[0]?.url ?? null,
    brandName: null,
  }));
}

export default function WishlistPage() {
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const {
    wishlist,
    toggleWishlist,
    setWishlistItems,
    setCartItems,
    addToCart,
  } = useStorefront();
  const [items, setItems] = useState<BackendWishlistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [movingKey, setMovingKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadBackendWishlist = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let res = await wishlistService.getWishlist();
      let backendItems = res.data?.items ?? [];

      // Sync any locally saved wishlist items into backend wishlist when signed in
      if (typeof window !== "undefined") {
        try {
          const raw = localStorage.getItem("ee_wishlist");
          const localItems = raw
            ? (JSON.parse(raw) as StorefrontProductSummary[])
            : [];
          const existingProductIds = new Set(
            backendItems.map((b) => b.productId)
          );
          const missing = localItems.filter(
            (l) => l.id && !existingProductIds.has(l.id)
          );
          if (missing.length > 0) {
            for (const m of missing) {
              await wishlistService.addItem(m.id).catch(() => {});
            }
            res = await wishlistService.getWishlist();
            backendItems = res.data?.items ?? [];
          }
        } catch {
          // Ignore local sync errors
        }
      }

      setItems(backendItems);
      setWishlistItems(toWishlistSummaries(backendItems));
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load wishlist"
      );
    } finally {
      setLoading(false);
    }
  }, [setWishlistItems]);

  useEffect(() => {
    if (!authLoading && isAuthenticated) {
      void loadBackendWishlist();
    }
  }, [authLoading, isAuthenticated, loadBackendWishlist]);

  async function handleMoveToCart(itemId: string) {
    setError(null);
    setMovingKey(itemId);
    try {
      await wishlistService.moveToCart(itemId);
      const next = items.filter((i) => i.id !== itemId);
      setItems(next);
      setWishlistItems(toWishlistSummaries(next));
      // Keep the header cart count in step with the server cart
      const cart = await cartService.getCart().catch(() => null);
      if (cart?.data) setCartItems(toCartLineItems(cart.data.cart.items));
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Move to cart failed"
      );
    } finally {
      setMovingKey(null);
    }
  }

  async function handleRemove(itemId: string) {
    setError(null);
    try {
      await wishlistService.removeItem(itemId);
      const next = items.filter((i) => i.id !== itemId);
      setItems(next);
      setWishlistItems(toWishlistSummaries(next));
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Remove failed");
    }
  }

  const showLoading = authLoading || (isAuthenticated && loading);
  const entries = isAuthenticated
    ? items.map((item) => ({
        key: item.id,
        name: item.product.name,
        slug: item.product.slug,
        price: item.product.basePrice,
        imageUrl: item.product.images[0]?.url ?? null,
        onMoveToCart: () => handleMoveToCart(item.id),
        onRemove: () => handleRemove(item.id),
      }))
    : wishlist.map((item) => ({
        key: item.id,
        name: item.name,
        slug: item.slug,
        price: item.basePrice,
        imageUrl: item.imageUrl,
        onMoveToCart: () => {
          addToCart({
            productId: item.id,
            variantId: item.id,
            sku: item.slug,
            name: item.name,
            variantName: "Standard",
            slug: item.slug,
            price: Number(item.basePrice) || 0,
            imageUrl: item.imageUrl,
            quantity: 1,
          });
          toggleWishlist(item);
        },
        onRemove: () => toggleWishlist(item),
      }));

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main>
        <PageHero
          title="Wishlist"
          description="Products you've saved for later."
          crumbs={[{ label: "Wishlist" }]}
        />
        <Container className="max-w-7xl py-5">
          {error && (
            <div role="alert" className="alert-error mb-5">
              {error}
            </div>
          )}

          {!authLoading && !isAuthenticated ? (
            <EmptyState
              title="Sign in to see your wishlist"
              description="Sign in or create an account to save products to your wishlist."
              actionLabel="Sign In"
              actionHref="/login?redirect=%2Fwishlist"
            />
          ) : showLoading ? (
            <CardGridSkeleton
              count={4}
              className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 2xl:grid-cols-5"
            />
          ) : entries.length === 0 ? (
            <EmptyState
              title="Your wishlist is empty"
              description="Tap the heart on any product to save it here."
              actionLabel="Browse Products"
              actionHref="/products"
            />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 2xl:grid-cols-5">
              {entries.map((entry) => (
                <div
                  key={entry.key}
                  className="card group flex flex-col justify-between p-4 transition hover:border-teal-400/60 hover:shadow-lg"
                >
                  <div>
                    <Link
                      href={`/products/${entry.slug}`}
                      className="block overflow-hidden rounded-xl bg-gradient-to-b from-slate-50 to-teal-50/60"
                    >
                      {entry.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={entry.imageUrl}
                          alt={entry.name}
                          className="h-44 w-full object-contain p-3 mix-blend-multiply transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-44 items-center justify-center text-xs text-slate-400">
                          No Image
                        </div>
                      )}
                    </Link>
                    <Link
                      href={`/products/${entry.slug}`}
                      className="mt-3.5 line-clamp-2 text-sm font-semibold text-slate-900 hover:text-teal-700"
                    >
                      {entry.name}
                    </Link>
                    <p className="mt-1 text-lg font-extrabold tracking-tight text-slate-900">
                      {formatINR(entry.price)}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center gap-3">
                    <button
                      type="button"
                      disabled={movingKey === entry.key}
                      onClick={entry.onMoveToCart}
                      className="btn-primary flex-1 disabled:opacity-60"
                    >
                      {movingKey === entry.key ? "Moving..." : "Move to Cart"}
                    </button>
                    <button
                      type="button"
                      onClick={entry.onRemove}
                      className="text-xs font-semibold text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
