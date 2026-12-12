"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Container } from "@/components";
import { AvailableCoupons } from "@/components/cart/AvailableCoupons";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHero } from "@/components/ui/PageHero";
import { PriceBreakdown } from "@/components/ui/PriceBreakdown";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { PanelSkeleton } from "@/components/ui/Skeletons";
import { ApiClientError, cartService } from "@/services";
import type {
  BackendCartItem,
  BackendCartResponse,
  BackendCartTotals,
} from "@/services/cartService";
import { useStorefront, type CartLineItem } from "@/store";
import type { ApiResponse } from "@/types";
import { formatINR } from "@/utils";
import { toCartLineItems } from "@/utils/cart";

export default function CartPage() {
  const { setCartItems } = useStorefront();
  const [items, setItems] = useState<BackendCartItem[]>([]);
  const [totals, setTotals] = useState<BackendCartTotals | null>(null);
  const [couponInput, setCouponInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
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

  /** Mutations return totals without the coupon, so re-price with it applied. */
  async function applyCartResponse(data: BackendCartResponse | undefined) {
    let next = data;
    const code = totals?.couponCode;
    if (code && next && next.cart.items.length > 0) {
      try {
        next = (await cartService.getCart(code)).data ?? next;
      } catch (err) {
        setError(
          `Coupon ${code} was removed: ${
            err instanceof ApiClientError
              ? err.message
              : "it no longer applies."
          }`
        );
      }
    }
    const nextItems = next?.cart.items ?? [];
    setItems(nextItems);
    setTotals(next?.totals ?? null);
    setCartItems(toCartLineItems(nextItems));
  }

  async function runCartUpdate(
    request: () => Promise<ApiResponse<BackendCartResponse>>,
    fallbackMessage: string
  ) {
    setError(null);
    setUpdating(true);
    try {
      const res = await request();
      await applyCartResponse(res.data ?? undefined);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : fallbackMessage);
    } finally {
      setUpdating(false);
    }
  }

  function handleQuantity(itemId: string, quantity: number) {
    return runCartUpdate(
      () => cartService.updateItem(itemId, quantity),
      "Couldn't update the quantity. Please try again."
    );
  }

  function handleRemove(itemId: string) {
    return runCartUpdate(
      () => cartService.removeItem(itemId),
      "Couldn't remove the item. Please try again."
    );
  }

  /** Prices the cart with this coupon, or without any when null. */
  async function changeCoupon(code: string | null) {
    setError(null);
    setUpdating(true);
    try {
      const res = code
        ? await cartService.applyCoupon(code)
        : await cartService.getCart();
      setItems(res.data?.cart.items ?? []);
      setTotals(res.data?.totals ?? null);
      setCouponInput("");
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Couldn't update the coupon. Please try again."
      );
    } finally {
      setUpdating(false);
    }
  }

  function handleApplyCoupon(e: FormEvent) {
    e.preventDefault();
    const code = couponInput.trim();
    if (code) void changeCoupon(code);
  }

  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main>
        <PageHero
          title="Shopping Cart"
          description={
            itemCount > 0
              ? `${itemCount} ${itemCount === 1 ? "item" : "items"} ready for checkout`
              : undefined
          }
          crumbs={[{ label: "Cart" }]}
        />
        <Container className="max-w-7xl py-8">
          {error && (
            <div role="alert" className="alert-error mb-5">
              {error}
            </div>
          )}

          {loading ? (
            <PanelSkeleton />
          ) : items.length === 0 ? (
            <EmptyState
              title="Your cart is empty"
              description="Add cables, switchgear, tools or audio components and they'll show up here."
              actionLabel="Continue Shopping"
              actionHref="/products"
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
              <ul className="card divide-y divide-slate-100">
                {items.map((item) => {
                  const { product } = item.variant;
                  const imageUrl = product.images[0]?.url;
                  return (
                    <li key={item.id} className="flex gap-4 p-4 sm:p-5">
                      <Link
                        href={`/products/${product.slug}`}
                        className="flex h-20 w-20 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-slate-50 p-1.5 sm:h-24 sm:w-24"
                      >
                        {imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={imageUrl}
                            alt={product.name}
                            className="h-full w-full object-contain mix-blend-multiply"
                          />
                        ) : (
                          <span className="text-[11px] text-slate-400">
                            No Image
                          </span>
                        )}
                      </Link>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <Link
                              href={`/products/${product.slug}`}
                              className="line-clamp-2 font-semibold text-slate-900 hover:text-teal-700"
                            >
                              {product.name}
                            </Link>
                            <p className="mt-0.5 break-words text-xs text-slate-500">
                              {item.variant.name} · SKU: {item.variant.sku}
                            </p>
                          </div>
                          <div className="flex-shrink-0 text-right">
                            <p className="font-bold text-slate-900">
                              {formatINR(
                                Number(item.variant.price) * item.quantity
                              )}
                            </p>
                            {item.quantity > 1 && (
                              <p className="text-xs text-slate-500">
                                {formatINR(item.variant.price)} each
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="mt-3 flex items-center gap-4">
                          <QuantityStepper
                            value={item.quantity}
                            disabled={updating}
                            onChange={(quantity) =>
                              handleQuantity(item.id, quantity)
                            }
                          />
                          <button
                            type="button"
                            disabled={updating}
                            onClick={() => handleRemove(item.id)}
                            className="text-xs font-semibold text-red-600 hover:underline disabled:opacity-50"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {totals && (
                <div className="card space-y-4 p-5 text-sm lg:sticky lg:top-24">
                  <h2 className="text-base font-bold text-slate-900">
                    Order Summary
                  </h2>

                  <form onSubmit={handleApplyCoupon} className="flex gap-2">
                    <input
                      type="text"
                      aria-label="Coupon code"
                      placeholder="Coupon code"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value)}
                      className="field min-w-0 flex-1"
                    />
                    <button
                      type="submit"
                      disabled={updating}
                      className="btn-secondary"
                    >
                      Apply
                    </button>
                  </form>
                  {totals.couponCode && (
                    <p className="flex items-center justify-between gap-3 text-xs font-semibold text-emerald-700">
                      <span className="break-all">
                        Coupon {totals.couponCode} applied
                      </span>
                      <button
                        type="button"
                        aria-label="Remove coupon"
                        disabled={updating}
                        onClick={() => void changeCoupon(null)}
                        className="text-red-600 hover:underline disabled:opacity-50"
                      >
                        Remove
                      </button>
                    </p>
                  )}
                  <AvailableCoupons
                    subtotal={Number(totals.subtotal)}
                    appliedCode={totals.couponCode}
                    disabled={updating}
                    onApply={(code) => void changeCoupon(code)}
                  />

                  <PriceBreakdown
                    subtotal={totals.subtotal}
                    discount={totals.discountTotal}
                    tax={totals.taxTotal}
                    shipping={totals.shippingEstimate}
                    total={totals.grandTotal}
                    shippingLabel="Estimated shipping"
                  />

                  <Link
                    href={
                      totals.couponCode
                        ? `/checkout?coupon=${encodeURIComponent(totals.couponCode)}`
                        : "/checkout"
                    }
                    className="btn-primary w-full"
                  >
                    Proceed to Checkout
                  </Link>
                  <Link
                    href="/products"
                    className="block text-center text-xs font-semibold text-teal-700 hover:text-teal-900"
                  >
                    Continue Shopping
                  </Link>
                </div>
              )}
            </div>
          )}
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
