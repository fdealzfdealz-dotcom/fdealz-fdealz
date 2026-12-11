"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Container } from "@/components";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { useAuth } from "@/hooks";
import { ApiClientError, wishlistService } from "@/services";
import type { BackendWishlistItem } from "@/services/wishlistService";
import { useStorefront, type StorefrontProductSummary } from "@/store";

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
  const { wishlist, toggleWishlist, setWishlistItems } = useStorefront();
  const [items, setItems] = useState<BackendWishlistItem[]>([]);
  const [loading, setLoading] = useState(false);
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
    try {
      await wishlistService.moveToCart(itemId);
      const next = items.filter((i) => i.id !== itemId);
      setItems(next);
      setWishlistItems(toWishlistSummaries(next));
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Move to cart failed"
      );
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
      setError(
        err instanceof ApiClientError ? err.message : "Remove failed"
      );
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <Container className="max-w-7xl py-10">
        <h1 className="text-2xl font-bold text-slate-900">Wishlist</h1>

        {error && (
          <div className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {!isAuthenticated ? (
          wishlist.length === 0 ? (
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
              <p className="text-sm text-slate-600">Your wishlist is empty.</p>
              <Link
                href="/products"
                className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white"
              >
                Browse Products
              </Link>
            </div>
          ) : (
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {wishlist.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <div>
                    <Link
                      href={`/products/${item.slug}`}
                      className="block overflow-hidden rounded-lg bg-slate-50 p-2"
                    >
                      {item.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.imageUrl}
                          alt={item.name}
                          className="h-40 w-full object-contain"
                        />
                      ) : (
                        <div className="flex h-40 items-center justify-center text-xs text-slate-400">
                          No Image
                        </div>
                      )}
                    </Link>
                    <Link
                      href={`/products/${item.slug}`}
                      className="mt-3 block font-semibold text-slate-900 hover:text-teal-700"
                    >
                      {item.name}
                    </Link>
                    <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                      ₹{item.basePrice}
                    </p>
                  </div>

                  <div className="mt-4 flex gap-2">
                    <Link
                      href={`/products/${item.slug}`}
                      className="flex-1 rounded bg-teal-700 px-3 py-1.5 text-center text-xs font-medium text-white hover:bg-teal-800"
                    >
                      View Product
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleWishlist(item)}
                      className="rounded border border-red-200 px-3 py-1.5 text-xs text-red-600 hover:bg-red-50"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )
        ) : loading ? (
          <p className="mt-6 text-sm text-slate-500">Loading wishlist...</p>
        ) : items.length === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
            <p className="text-sm text-slate-600">Your wishlist is empty.</p>
            <Link
              href="/products"
              className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div>
                  <Link
                    href={`/products/${item.product.slug}`}
                    className="block overflow-hidden rounded-lg bg-slate-50 p-2"
                  >
                    {item.product.images[0]?.url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.product.images[0].url}
                        alt={item.product.name}
                        className="h-40 w-full object-contain"
                      />
                    ) : (
                      <div className="flex h-40 items-center justify-center text-xs text-slate-400">
                        No Image
                      </div>
                    )}
                  </Link>
                  <Link
                    href={`/products/${item.product.slug}`}
                    className="mt-3 block font-semibold text-slate-900 hover:text-teal-700"
                  >
                    {item.product.name}
                  </Link>
                  <p className="mt-1 font-mono text-sm font-bold text-slate-900">
                    ₹{item.product.basePrice}
                  </p>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => handleMoveToCart(item.id)}
                    className="flex-1 rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Move to Cart
                  </button>
                  <button
                    type="button"
                    onClick={() => handleRemove(item.id)}
                    className="rounded border border-red-200 px-3 py-1.5 text-xs text-red-600"
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Container>
      <SiteFooter />
    </div>
  );
}
