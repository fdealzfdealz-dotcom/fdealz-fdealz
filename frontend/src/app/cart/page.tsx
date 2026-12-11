"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Container } from "@/components";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ApiClientError, cartService } from "@/services";
import type {
  BackendCartItem,
  BackendCartTotals,
} from "@/services/cartService";
import { useStorefront, type CartLineItem } from "@/store";

function toCartLineItems(backendItems: BackendCartItem[]): CartLineItem[] {
  return backendItems.map((item) => ({
    productId: item.variant.product.id,
    variantId: item.variantId,
    sku: item.variant.sku,
    name: item.variant.product.name,
    slug: item.variant.product.slug,
    variantName: item.variant.name,
    price: Number(item.unitPriceSnapshot),
    imageUrl: item.variant.product.images[0]?.url ?? null,
    quantity: item.quantity,
  }));
}

export default function CartPage() {
  const { setCartItems } = useStorefront();
  const [items, setItems] = useState<BackendCartItem[]>([]);
  const [totals, setTotals] = useState<BackendCartTotals | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadCart = useCallback(
    async (couponCode?: string) => {
      setLoading(true);
      setError(null);
      try {
        let res = await cartService.getCart(couponCode);
        let backendItems = res.data?.cart.items ?? [];

        // If backend cart is empty but localStorage has items (e.g. added before sync), push them to backend
        if (backendItems.length === 0 && typeof window !== "undefined") {
          try {
            const raw = localStorage.getItem("ee_cart");
            const localItems = raw ? (JSON.parse(raw) as CartLineItem[]) : [];
            if (localItems.length > 0) {
              for (const local of localItems) {
                if (local.variantId && local.quantity > 0) {
                  await cartService.addItem(local.variantId, local.quantity);
                }
              }
              res = await cartService.getCart(couponCode);
              backendItems = res.data?.cart.items ?? [];
            }
          } catch {
            // Ignore localStorage sync errors
          }
        }

        setItems(backendItems);
        setTotals(res.data?.totals ?? null);
        setCartItems(toCartLineItems(backendItems));
      } catch (err) {
        setError(
          err instanceof ApiClientError ? err.message : "Failed to load cart"
        );
      } finally {
        setLoading(false);
      }
    },
    [setCartItems]
  );

  useEffect(() => {
    void loadCart();
  }, [loadCart]);

  async function handleQuantity(itemId: string, quantity: number) {
    setError(null);
    try {
      const res = await cartService.updateItem(itemId, quantity);
      const nextItems = res.data?.cart.items ?? [];
      setItems(nextItems);
      setTotals(res.data?.totals ?? null);
      setCartItems(toCartLineItems(nextItems));
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Update failed"
      );
    }
  }

  async function handleRemove(itemId: string) {
    setError(null);
    try {
      const res = await cartService.removeItem(itemId);
      const nextItems = res.data?.cart.items ?? [];
      setItems(nextItems);
      setTotals(res.data?.totals ?? null);
      setCartItems(toCartLineItems(nextItems));
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Remove failed"
      );
    }
  }

  async function handleApplyCoupon(e: FormEvent) {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setError(null);
    try {
      const res = await cartService.applyCoupon(couponInput.trim());
      setItems(res.data?.cart.items ?? []);
      setTotals(res.data?.totals ?? null);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Invalid coupon"
      );
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <Container className="max-w-5xl py-10">
        <h1 className="text-2xl font-bold text-slate-900">Shopping Cart</h1>

        {error && (
          <div className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <p className="mt-6 text-sm text-slate-500">Loading cart...</p>
        ) : items.length === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
            <p className="text-sm text-slate-600">Your cart is empty.</p>
            <Link
              href="/products"
              className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white"
            >
              Continue Shopping
            </Link>
          </div>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_340px]">
            <div className="space-y-3">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between rounded-xl border border-slate-200 p-4"
                >
                  <div>
                    <Link
                      href={`/products/${item.variant.product.slug}`}
                      className="font-semibold text-slate-900 hover:text-teal-700"
                    >
                      {item.variant.product.name}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {item.variant.name} · SKU: {item.variant.sku}
                    </p>
                    <p className="mt-1 font-mono text-sm font-semibold text-slate-900">
                      ₹{item.variant.price}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="flex items-center rounded border border-slate-300">
                      <button
                        type="button"
                        onClick={() => handleQuantity(item.id, item.quantity - 1)}
                        className="px-2.5 py-1 text-sm"
                      >
                        −
                      </button>
                      <span className="px-3 text-sm">{item.quantity}</span>
                      <button
                        type="button"
                        onClick={() => handleQuantity(item.id, item.quantity + 1)}
                        className="px-2.5 py-1 text-sm"
                      >
                        +
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemove(item.id)}
                      className="text-xs text-red-600 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {totals && (
              <div className="h-fit space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5 text-sm">
                <h2 className="text-base font-semibold text-slate-900">
                  Order Summary
                </h2>

                <form onSubmit={handleApplyCoupon} className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Coupon code"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="submit"
                    className="rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
                  >
                    Apply
                  </button>
                </form>

                <dl className="space-y-2 border-t border-slate-200 pt-3">
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Subtotal</dt>
                    <dd className="font-mono">₹{totals.subtotal}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Discount</dt>
                    <dd className="font-mono text-emerald-700">
                      -₹{totals.discountTotal}
                    </dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Estimated Tax (GST)</dt>
                    <dd className="font-mono">₹{totals.taxTotal}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-slate-600">Shipping Estimate</dt>
                    <dd className="font-mono">₹{totals.shippingEstimate}</dd>
                  </div>
                  <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold">
                    <dt>Final Total</dt>
                    <dd className="font-mono">₹{totals.grandTotal}</dd>
                  </div>
                </dl>

                <Link
                  href="/checkout"
                  className="block w-full rounded-lg bg-teal-700 px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-teal-800"
                >
                  Proceed to Checkout
                </Link>
              </div>
            )}
          </div>
        )}
      </Container>
      <SiteFooter />
    </div>
  );
}
