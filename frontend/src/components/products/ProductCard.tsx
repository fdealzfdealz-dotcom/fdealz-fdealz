"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { trackAnalyticsEvent } from "@/components/analytics/GoogleAnalytics";
import { useAuth } from "@/hooks";
import { ApiClientError, cartService } from "@/services";
import { useStorefront } from "@/store";
import { formatINR, productImageUrl, protectedImageProps } from "@/utils";
import { flyToCart } from "./flyToCart";

interface CardVariant {
  id: string;
  sku: string;
  name: string;
  price: string;
  compareAtPrice?: string | null;
  isDefault: boolean;
  isActive: boolean;
  inventory: { quantityOnHand: number; quantityReserved: number } | null;
}

/** The variant "Add to cart" buys: the default one, else the first active. */
function pickCardVariant(variants: CardVariant[] | undefined) {
  const active = (variants ?? []).filter((v) => v.isActive);
  return active.find((v) => v.isDefault) ?? active[0] ?? null;
}

export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  basePrice: string;
  compareAtPrice?: string | null;
  brand?: { name: string } | null;
  images?: Array<{ url: string; altText?: string | null }>;
  /** Without variants the card links to the product page instead of adding. */
  variants?: CardVariant[];
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const {
    toggleWishlist,
    isInWishlist,
    cart,
    addToCart,
    updateCartQuantity,
    removeFromCart,
  } = useStorefront();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const inWishlist = isInWishlist(product.id);
  const [cartBusy, setCartBusy] = useState(false);
  const imageBoxRef = useRef<HTMLDivElement>(null);
  const [cartError, setCartError] = useState<string | null>(null);
  // Bumped on each add, so the burst animation plays again every time
  const [heartBurst, setHeartBurst] = useState(0);

  const variant = pickCardVariant(product.variants);
  // Units held by unpaid orders can't be bought, matching the server's check
  const available = variant?.inventory
    ? variant.inventory.quantityOnHand - variant.inventory.quantityReserved
    : Infinity;
  const inStock = available > 0;
  const qtyInCart = variant
    ? cart.find((line) => line.variantId === variant.id)?.quantity ?? 0
    : 0;

  useEffect(() => {
    if (!cartError) return;
    const timer = setTimeout(() => setCartError(null), 4000);
    return () => clearTimeout(timer);
  }, [cartError]);

  /**
   * Runs a cart change on the server, then applies it to the local cart.
   * A refusal (e.g. not enough stock) shows its message and changes nothing;
   * if the server can't be reached the local cart still changes, and it is
   * synced on the next /cart visit.
   */
  async function runCartChange(server: () => Promise<unknown>, local: () => void) {
    if (!variant || cartBusy) return;
    setCartError(null);
    setCartBusy(true);
    try {
      await server();
    } catch (err) {
      if (err instanceof ApiClientError && err.status < 500) {
        setCartError(err.message);
        setCartBusy(false);
        return;
      }
    }
    local();
    setCartBusy(false);
  }

  /** Adds one unit: the first "Add to cart" and every "+". */
  function handleAdd() {
    if (!variant) return;
    const price = Number(variant.price) || Number(product.basePrice) || 0;
    return runCartChange(
      () => cartService.addItem(variant.id, 1),
      () => {
        if (qtyInCart > 0) {
          updateCartQuantity(variant.id, qtyInCart + 1);
        } else {
          addToCart({
            productId: product.id,
            variantId: variant.id,
            sku: variant.sku,
            name: product.name,
            slug: product.slug,
            variantName: variant.name,
            price,
            imageUrl: product.images?.[0]?.url ?? null,
            quantity: 1,
          });
        }
        flyToCart(imageBoxRef.current, productImageUrl(product.images?.[0]?.url) || null);
        trackAnalyticsEvent("add_to_cart", {
          currency: "INR",
          value: price,
          items: [{ item_id: variant.sku, item_name: product.name, price, quantity: 1 }],
        });
      }
    );
  }

  /** Takes one unit off; at zero the line leaves the cart. */
  function handleRemoveOne() {
    if (!variant || qtyInCart <= 0) return;
    const next = qtyInCart - 1;
    return runCartChange(
      async () => {
        // The server changes cart lines by their own id, so look it up
        const res = await cartService.getCart();
        const line = res.data?.cart.items.find((i) => i.variantId === variant.id);
        if (!line) return;
        if (next > 0) await cartService.updateItem(line.id, next);
        else await cartService.removeItem(line.id);
      },
      () => {
        if (next > 0) updateCartQuantity(variant.id, next);
        else removeFromCart(variant.id);
      }
    );
  }
  const imageUrl = product.images?.[0]?.url ?? null;
  // The price "Add to cart" charges: the same style the product page opens with
  const shownPrice = variant?.price ?? product.basePrice;
  const shownMrp = variant?.compareAtPrice ?? product.compareAtPrice ?? null;
  const priceNum = Number(shownPrice);
  const mrpNum = shownMrp ? Number(shownMrp) : 0;
  const discountPct =
    mrpNum > priceNum ? Math.round(((mrpNum - priceNum) / mrpNum) * 100) : 0;

  return (
    <div
      data-reveal
      className="card card-glow group relative flex min-w-0 flex-col justify-between overflow-hidden p-2.5 hover:-translate-y-1.5 hover:border-teal-600/50 sm:p-4"
    >
      {/* Logo-colored accent bar that slides in on hover */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-1 origin-left scale-x-0 bg-gradient-to-r from-[#06333f] via-teal-600 to-[#45e8c7] transition-transform duration-300 group-hover:scale-x-100"
      />
      <div>
        <div ref={imageBoxRef} className="card-shine relative mb-2.5 overflow-hidden sm:mb-3.5 rounded-xl bg-[radial-gradient(circle_at_50%_40%,#ffffff_0%,#f0fdfa_70%,#ccfbf1_140%)] ring-1 ring-inset ring-teal-100/70">
          <Link href={`/products/${product.slug}`} className="block">
            {imageUrl ? (
              <img
                src={productImageUrl(imageUrl)}
                alt={product.name}
                loading="lazy"
                {...protectedImageProps}
                className="protected-img h-32 w-full object-contain p-2 mix-blend-multiply sm:h-44 sm:p-3 transition duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-32 items-center justify-center text-xs sm:h-44 text-slate-400">
                No Image
              </div>
            )}
          </Link>

          {discountPct > 0 && (
            <span className="absolute left-1.5 top-1.5 rounded-full bg-[#06333f] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#45e8c7] shadow-sm sm:left-2.5 sm:top-2.5 sm:px-2.5 sm:py-1">
              {discountPct}% OFF
            </span>
          )}

          <button
            type="button"
            onClick={() => {
              // The wishlist is for signed-in customers only
              if (!isAuthenticated) {
                const back = `${window.location.pathname}${window.location.search}`;
                router.push(`/login?redirect=${encodeURIComponent(back)}`);
                return;
              }
              if (!inWishlist) setHeartBurst((n) => n + 1);
              toggleWishlist({
                id: product.id,
                name: product.name,
                slug: product.slug,
                basePrice: product.basePrice,
                compareAtPrice: product.compareAtPrice ?? null,
                imageUrl,
                brandName: product.brand?.name ?? null,
              });
            }}
            className={`group/heart absolute right-2 top-2 z-10 flex h-8 w-8 items-center justify-center rounded-full shadow-[0_2px_8px_-2px_rgba(6,51,63,0.25)] ring-1 backdrop-blur-sm transition duration-200 hover:-translate-y-0.5 active:scale-90 sm:right-2.5 sm:top-2.5 sm:h-9 sm:w-9 ${
              inWishlist
                ? "bg-white text-teal-700 ring-teal-200"
                : "bg-white/85 text-slate-400 ring-slate-200/80 hover:text-teal-700 hover:ring-teal-200"
            }`}
            aria-pressed={inWishlist}
            aria-label={`${inWishlist ? "Remove" : "Add"} ${product.name} ${inWishlist ? "from" : "to"} wishlist`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill={inWishlist ? "currentColor" : "none"}
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={`h-4 w-4 transition-transform duration-200 group-hover/heart:scale-110 sm:h-[18px] sm:w-[18px] ${
                inWishlist ? "animate-heart-pop" : "group-hover/heart:fill-teal-50"
              }`}
              aria-hidden="true"
            >
              <path d="M20.42 4.58a5.4 5.4 0 0 0-7.65 0l-.77.78-.77-.78a5.4 5.4 0 0 0-7.65 0C1.46 6.7 1.33 10.28 4 13l8 8 8-8c2.67-2.72 2.54-6.3.42-8.42Z" />
            </svg>
            {inWishlist && heartBurst > 0 && (
              <span key={heartBurst} aria-hidden="true" className="heart-burst" />
            )}
          </button>
        </div>

        <p className="flex items-center gap-1.5 truncate text-[10px] font-bold uppercase tracking-wider text-teal-700 sm:text-[11px]">
          <span aria-hidden="true" className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-[#45e8c7]" />
          {product.brand?.name ?? "Electrical"}
        </p>
        <Link
          href={`/products/${product.slug}`}
          className="mt-1 line-clamp-2 text-[13px] font-semibold leading-snug text-[#06333f] transition-colors hover:text-teal-700 sm:text-sm"
        >
          {product.name}
        </Link>
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-1.5 border-t border-dashed border-teal-100 pt-3 sm:mt-4 sm:gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-base font-extrabold tracking-tight text-[#06333f] sm:text-lg">
              {formatINR(shownPrice)}
            </span>
            {shownMrp && mrpNum > priceNum && (
              <span className="text-xs text-slate-400 line-through">
                {formatINR(shownMrp)}
              </span>
            )}
          </div>
          {mrpNum > priceNum && (
            <p className="mt-0.5 text-[10px] font-semibold text-teal-700 sm:text-[11px]">
              You save {formatINR(Math.round((mrpNum - priceNum) * 100) / 100)}
            </p>
          )}
        </div>
        {!variant ? (
          <Link
            href={`/products/${product.slug}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-3 py-1.5 text-[11px] font-semibold text-white transition hover:bg-[#06333f] sm:text-xs"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true"><path d="M6 6h15l-1.5 8.5a2 2 0 0 1-2 1.5H8.5a2 2 0 0 1-2-1.5L5 3H2" /><circle cx="9" cy="20" r="1.2" /><circle cx="18" cy="20" r="1.2" /></svg>
            View
          </Link>
        ) : qtyInCart > 0 ? (
          // In the cart: − quantity + stepper, in the logo colors
          <div
            role="group"
            aria-label={`Quantity of ${product.name} in cart`}
            aria-busy={cartBusy}
            className="inline-flex items-center rounded-full bg-[#06333f] p-0.5 shadow-sm"
          >
            <button
              type="button"
              onClick={handleRemoveOne}
              disabled={cartBusy}
              aria-label={qtyInCart === 1 ? `Remove ${product.name} from cart` : "Decrease quantity"}
              className="flex h-7 w-7 items-center justify-center rounded-full text-[#45e8c7] transition hover:bg-white/10 active:scale-90 disabled:opacity-60 sm:h-8 sm:w-8"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden="true">
                <path d="M5 12h14" />
              </svg>
            </button>
            <span
              aria-live="polite"
              className={`min-w-[1.75rem] text-center text-xs font-bold tabular-nums text-white transition-opacity sm:text-sm ${
                cartBusy ? "opacity-60" : ""
              }`}
            >
              {qtyInCart}
            </span>
            <button
              type="button"
              onClick={handleAdd}
              disabled={cartBusy || qtyInCart >= available}
              aria-label="Increase quantity"
              title={qtyInCart >= available ? "No more stock" : undefined}
              className="flex h-7 w-7 items-center justify-center rounded-full bg-[#45e8c7] text-[#06333f] transition hover:bg-white active:scale-90 disabled:cursor-not-allowed disabled:opacity-40 sm:h-8 sm:w-8"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          </div>
        ) : !inStock ? (
          <span className="rounded-full bg-slate-100 px-3 py-1.5 text-[11px] font-semibold text-slate-500 sm:text-xs">
            Out of stock
          </span>
        ) : (
          <button
            type="button"
            onClick={handleAdd}
            disabled={cartBusy}
            aria-label={`Add ${product.name} to cart`}
            className="inline-flex items-center gap-1.5 rounded-full bg-teal-700 px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm transition hover:bg-[#06333f] active:scale-95 disabled:cursor-wait disabled:opacity-80 sm:text-xs"
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true"><path d="M6 6h15l-1.5 8.5a2 2 0 0 1-2 1.5H8.5a2 2 0 0 1-2-1.5L5 3H2" /><circle cx="9" cy="20" r="1.2" /><circle cx="18" cy="20" r="1.2" /></svg>
            {cartBusy ? "Adding…" : "Add to cart"}
          </button>
        )}
      </div>
      {cartError && (
        <p role="alert" className="mt-2 text-[11px] font-medium text-rose-600 [overflow-wrap:anywhere]">
          {cartError}
        </p>
      )}
    </div>
  );
}
