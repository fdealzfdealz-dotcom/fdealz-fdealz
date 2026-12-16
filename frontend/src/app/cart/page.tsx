"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Container } from "@/components";
import { CouponBox } from "@/components/cart/CouponBox";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ProductCard } from "@/components/products/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHero } from "@/components/ui/PageHero";
import { PriceBreakdown } from "@/components/ui/PriceBreakdown";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { PanelSkeleton } from "@/components/ui/Skeletons";
import { ApiClientError, cartService, productService } from "@/services";
import type {
  BackendCartItem,
  BackendCartResponse,
  BackendCartTotals,
} from "@/services/cartService";
import { useStorefront, type CartLineItem } from "@/store";
import type { ApiResponse, ProductDetail } from "@/types";
import { formatINR } from "@/utils";
import { toCartLineItems } from "@/utils/cart";

export default function CartPage() {
  const { cart, setCartItems } = useStorefront();
  const [items, setItems] = useState<BackendCartItem[]>([]);
  const [totals, setTotals] = useState<BackendCartTotals | null>(null);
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

  // Related products for what's in the cart, fetched once when the cart first
  // loads so a product added from this list stays in place with its stepper.
  const [related, setRelated] = useState<ProductDetail[]>([]);
  const relatedLoaded = useRef(false);
  useEffect(() => {
    if (loading || relatedLoaded.current) return;
    relatedLoaded.current = true;
    const inCart = new Set(items.map((item) => item.variant.product.id));
    const slugs = Array.from(
      new Set(items.map((item) => item.variant.product.slug))
    ).slice(0, 3);
    void (async () => {
      const lists = await Promise.all(
        slugs.map((slug) =>
          productService
            .getRelated(slug)
            .then((res) => res.data ?? [])
            .catch(() => [] as ProductDetail[])
        )
      );
      const picked = new Map<string, ProductDetail>();
      const take = (list: ProductDetail[]) => {
        for (const product of list) {
          if (picked.size >= 8) return;
          if (!inCart.has(product.id)) picked.set(product.id, product);
        }
      };
      lists.forEach(take);
      if (picked.size === 0) {
        const featured = await productService
          .getFeatured(8)
          .then((res) => res.data ?? [])
          .catch(() => [] as ProductDetail[]);
        take(featured);
      }
      setRelated(Array.from(picked.values()));
    })();
  }, [loading, items]);

  // A product card on this page changes the shared cart directly; when it no
  // longer matches the lines shown here, re-read the cart from the server.
  const storeSignature = cart
    .map((line) => `${line.variantId}:${line.quantity}`)
    .sort()
    .join("|");
  const pageSignature = items
    .map((item) => `${item.variantId}:${item.quantity}`)
    .sort()
    .join("|");
  const couponCode = totals?.couponCode;
  useEffect(() => {
    if (loading || updating || storeSignature === pageSignature) return;
    let active = true;
    cartService
      .getCart(couponCode ?? undefined)
      .then((res) => {
        if (!active) return;
        setItems(res.data?.cart.items ?? []);
        setTotals(res.data?.totals ?? null);
      })
      .catch(() => {
        // Keep the current view; the next change will try again
      });
    return () => {
      active = false;
    };
  }, [storeSignature, pageSignature, loading, updating, couponCode]);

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
  async function changeCoupon(code: string | null): Promise<boolean> {
    setError(null);
    setUpdating(true);
    try {
      const res = code
        ? await cartService.applyCoupon(code)
        : await cartService.getCart();
      setItems(res.data?.cart.items ?? []);
      setTotals(res.data?.totals ?? null);
      return true;
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Couldn't update the coupon. Please try again."
      );
      return false;
    } finally {
      setUpdating(false);
    }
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
        <Container className="max-w-7xl py-5">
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
            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:items-start">
              <ul className="card divide-y divide-slate-100 lg:col-start-1 lg:row-start-1">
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
                              {item.variant.name}
                            </p>
                          </div>
                          <div className="flex-shrink-0 text-right">
                            <p className="font-bold text-slate-900">
                              {formatINR(
                                Number(item.unitPrice ?? item.variant.price) * item.quantity
                              )}
                            </p>
                            {(item.quantityDiscountPercent ?? 0) > 0 && (
                              <p className="text-xs text-slate-400 line-through">
                                {formatINR(Number(item.variant.price) * item.quantity)}
                              </p>
                            )}
                            {item.quantity > 1 && (
                              <p className="text-xs text-slate-500">
                                {formatINR(item.unitPrice ?? item.variant.price)} each
                              </p>
                            )}
                            {(item.quantityDiscountPercent ?? 0) > 0 && (
                              <p className="mt-0.5 inline-block rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                {item.quantityDiscountPercent}% bulk discount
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
                <div className="card space-y-4 p-5 text-sm lg:sticky lg:top-32 lg:col-start-2 lg:row-span-2 lg:row-start-1">
                  <h2 className="text-base font-bold text-slate-900">
                    Order Summary
                  </h2>

                  <CouponBox
                    subtotal={Number(totals.subtotal)}
                    appliedCode={totals.couponCode}
                    disabled={updating}
                    onChange={changeCoupon}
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

              {related.length > 0 && (
                <RelatedProducts
                  products={related}
                  className="lg:col-start-1 lg:row-start-2"
                />
              )}
            </div>
          )}

          {!loading && items.length === 0 && related.length > 0 && (
            <RelatedProducts products={related} className="mt-5" />
          )}
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}

function RelatedProducts({
  products,
  className = "",
}: {
  products: ProductDetail[];
  className?: string;
}) {
  return (
    <section aria-labelledby="cart-related" className={className}>
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-widest text-teal-700">
            You may also like
          </p>
          <h2
            id="cart-related"
            className="mt-0.5 text-lg font-extrabold text-brand-deep sm:text-xl"
          >
            Related products
          </h2>
        </div>
        <Link
          href="/products"
          className="shrink-0 text-sm font-semibold text-teal-700 hover:text-teal-900"
        >
          View all →
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
