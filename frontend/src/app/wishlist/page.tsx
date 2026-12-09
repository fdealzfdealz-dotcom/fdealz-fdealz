"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Container } from "@/components";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { useAuth } from "@/hooks";
import { ApiClientError, wishlistService } from "@/services";
import type { BackendWishlistItem } from "@/services/wishlistService";

export default function WishlistPage() {
  const { isAuthenticated } = useAuth();
  const [items, setItems] = useState<BackendWishlistItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isAuthenticated) return;
    setLoading(true);
    wishlistService
      .getWishlist()
      .then((res) => setItems(res.data?.items ?? []))
      .catch((err) =>
        setError(
          err instanceof ApiClientError ? err.message : "Failed to load wishlist"
        )
      )
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  async function handleMoveToCart(itemId: string) {
    setError(null);
    try {
      await wishlistService.moveToCart(itemId);
      setItems((prev) => prev.filter((i) => i.id !== itemId));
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
      setItems((prev) => prev.filter((i) => i.id !== itemId));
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
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
            <p className="text-sm text-slate-600">
              Sign in to view and manage your saved wishlist.
            </p>
            <Link
              href="/login"
              className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white"
            >
              Sign In
            </Link>
          </div>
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
                    className="font-semibold text-slate-900 hover:text-teal-700"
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
