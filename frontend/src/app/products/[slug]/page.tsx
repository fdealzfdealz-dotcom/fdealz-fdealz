"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Container } from "@/components";
import { trackAnalyticsEvent } from "@/components/analytics/GoogleAnalytics";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ProductCard } from "@/components/products/ProductCard";
import { flyToCart } from "@/components/products/flyToCart";
import {
  ProductImageLightbox,
  ZoomableProductImage,
} from "@/components/products/ProductImageZoom";
import {
  ProductVideoPlayer,
  ProductVideoThumb,
} from "@/components/products/ProductVideo";
import { ProductReviews } from "@/components/reviews/ProductReviews";
import { JsonLd } from "@/components/seo/JsonLd";
import { EmptyState } from "@/components/ui/EmptyState";
import { QuantityStepper } from "@/components/ui/QuantityStepper";
import { PanelSkeleton } from "@/components/ui/Skeletons";
import { ApiClientError, cartService, productService } from "@/services";
import type { ProductReview } from "@/services/productService";
import { useStorefront } from "@/store";
import type { ProductDetail } from "@/types";
import { formatINR, productImageUrl, protectedImageProps } from "@/utils";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params?.slug ?? "";
  const { addToCart, recordRecentlyViewed, cart, updateCartQuantity } = useStorefront();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [related, setRelated] = useState<ProductDetail[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [reviewFilter, setReviewFilter] = useState<"top" | "5" | "1">("top");
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [addedBanner, setAddedBanner] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    setActiveMediaIdx(0);
    setQuantity(1);

    Promise.all([
      productService.getBySlug(slug),
      productService
        .getRelated(slug)
        .catch(() => ({ data: [] as ProductDetail[] })),
      productService
        .getReviews(slug)
        .catch(() => ({ data: [] as ProductReview[] })),
    ])
      .then(([prodRes, relRes, revRes]) => {
        const loaded = prodRes.data ?? null;
        setProduct(loaded);
        setRelated(relRes.data ?? []);
        setReviews(revRes.data ?? []);
        if (loaded) {
          recordRecentlyViewed(loaded);
          if (loaded.variants?.[0]) {
            setSelectedVariantId(loaded.variants[0].id);
          }
        }
      })
      .catch((err) => {
        setError(
          err instanceof ApiClientError ? err.message : "Product not found"
        );
      })
      .finally(() => setLoading(false));
  }, [slug, recordRecentlyViewed]);

  // One gallery: images first, then videos
  const images = product?.images ?? [];
  const videos = product?.videos ?? [];
  const mediaCount = images.length + videos.length;
  const activeImage = images[activeMediaIdx];
  const activeVideo = videos[activeMediaIdx - images.length];

  const activeVariant =
    product?.variants.find((v) => v.id === selectedVariantId) ??
    product?.variants[0];

  // Units held by unpaid orders can't be bought, matching the server's check
  const stockQty = Math.max(
    0,
    (activeVariant?.inventory?.quantityOnHand ?? 0) -
      (activeVariant?.inventory?.quantityReserved ?? 0)
  );
  const isAvailable = stockQty > 0;
  const activePrice = Number(activeVariant?.price ?? product?.basePrice ?? 0);
  // Once this style is in the cart, the stepper edits the cart line itself
  const qtyInCart = activeVariant
    ? cart.find((line) => line.variantId === activeVariant.id)?.quantity ?? 0
    : 0;
  const inCart = qtyInCart > 0;
  const shownQuantity = inCart ? qtyInCart : quantity;
  const cartSyncTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (cartSyncTimer.current) clearTimeout(cartSyncTimer.current);
    },
    []
  );

  /**
   * The stepper's + / −: before adding, it only picks how many to add; once the
   * style is in the cart, it changes the cart right away. The cart updates on
   * screen at once and is saved to the server after the clicks settle; if the
   * server refuses (e.g. not enough stock), the cart goes back to what it holds.
   */
  function changeQuantity(next: number) {
    const q = Math.min(Math.max(1, next), Math.max(1, stockQty), 99);
    if (!inCart || !activeVariant) {
      setQuantity(q);
      return;
    }
    const variantId = activeVariant.id;
    const previous = qtyInCart;
    setAddError(null);
    updateCartQuantity(variantId, q);
    if (cartSyncTimer.current) clearTimeout(cartSyncTimer.current);
    cartSyncTimer.current = setTimeout(async () => {
      try {
        // The server changes cart lines by their own id, so look it up
        const res = await cartService.getCart();
        const line = res.data?.cart.items.find((i) => i.variantId === variantId);
        if (line) await cartService.updateItem(line.id, q);
        else await cartService.addItem(variantId, q);
      } catch (err) {
        if (err instanceof ApiClientError && err.status < 500) {
          setAddError(err.message);
          updateCartQuantity(variantId, previous);
        }
        // Server unreachable: the local cart keeps it and syncs on /cart
      }
    }, 400);
  }

  // Options customers choose by (Length, Pack...), when every variant has them;
  // otherwise the variants show as one list of style names
  const optionNames = Array.from(
    new Set(
      (product?.variants ?? []).flatMap((v) =>
        Object.keys(v.options ?? {}).filter((k) => k !== "style")
      )
    )
  );
  const optionGroups =
    optionNames.length > 0 &&
    (product?.variants ?? []).every((v) =>
      optionNames.every((n) => String(v.options?.[n] ?? "").trim() !== "")
    )
      ? optionNames.map((name) => ({
          name,
          values: Array.from(
            new Set((product?.variants ?? []).map((v) => String(v.options?.[name])))
          ),
        }))
      : [];
  /** Whether a value fits the other options already chosen */
  const matchesOthers = (optName: string, value: string) =>
    (product?.variants ?? []).some(
      (v) =>
        String(v.options?.[optName]) === value &&
        optionNames.every(
          (n) => n === optName || String(v.options?.[n]) === String(activeVariant?.options?.[n])
        )
    );
  /** The variant for a chosen value: keep the other choices if possible */
  const pickVariant = (optName: string, value: string) => {
    const withValue = (product?.variants ?? []).filter(
      (v) => String(v.options?.[optName]) === value
    );
    return (
      withValue.find((v) =>
        optionNames.every(
          (n) => n === optName || String(v.options?.[n]) === String(activeVariant?.options?.[n])
        )
      ) ?? withValue[0]
    );
  };
  // MRP of the chosen style, so price and MRP always belong together
  const mrpPrice = Number(activeVariant?.compareAtPrice ?? product?.compareAtPrice ?? 0);
  const discountPct =
    mrpPrice > activePrice
      ? Math.round(((mrpPrice - activePrice) / mrpPrice) * 100)
      : 0;

  // The product photo flies from here into the navbar cart on "Add to cart"
  const galleryRef = useRef<HTMLDivElement>(null);

  async function handleAddToCart(redirectToCart = false) {
    if (!product || !activeVariant) return;
    setAddError(null);
    setAddedBanner(false);
    setAdding(true);
    try {
      await cartService.addItem(activeVariant.id, quantity);
    } catch (err) {
      if (err instanceof ApiClientError && err.status < 500) {
        // The server refused the item (e.g. not enough stock)
        setAddError(err.message);
        return;
      }
      // Server unreachable: keep it locally, it syncs on the next /cart visit
    } finally {
      setAdding(false);
    }
    addToCart({
      productId: product.id,
      variantId: activeVariant.id,
      sku: activeVariant.sku,
      name: product.name,
      slug: product.slug,
      variantName: activeVariant.name,
      price: activePrice,
      imageUrl: product.images[0]?.url ?? null,
      quantity,
    });
    if (!redirectToCart) {
      flyToCart(
        galleryRef.current,
        productImageUrl(activeImage?.url ?? product.images[0]?.url) || null
      );
    }
    trackAnalyticsEvent("add_to_cart", {
      currency: "INR",
      value: activePrice * quantity,
      items: [
        {
          item_id: activeVariant.sku,
          item_name: product.name,
          price: activePrice,
          quantity,
        },
      ],
    });
    if (redirectToCart) {
      router.push("/cart");
    } else {
      setAddedBanner(true);
      setTimeout(() => setAddedBanner(false), 2500);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <Container className="max-w-7xl py-6">
        {loading ? (
          <PanelSkeleton className="h-[520px]" />
        ) : error || !product ? (
          <EmptyState
            title="Product not found"
            description={error ?? "This product may no longer be available."}
            actionLabel="Browse Products"
            actionHref="/products"
          />
        ) : (
          <div className="flex flex-col gap-10">
            <JsonLd
              data={{
                "@context": "https://schema.org",
                "@type": "Product",
                name: product.name,
                sku: activeVariant?.sku ?? product.sku,
                description:
                  product.shortDescription ||
                  product.description ||
                  product.name,
                image: product.images.map((img) => img.url),
                ...(product.brand
                  ? { brand: { "@type": "Brand", name: product.brand.name } }
                  : {}),
                offers: {
                  "@type": "Offer",
                  priceCurrency: "INR",
                  price: activePrice.toFixed(2),
                  availability: isAvailable
                    ? "https://schema.org/InStock"
                    : "https://schema.org/OutOfStock",
                },
              }}
            />
            <div>
              <nav
                aria-label="Breadcrumb"
                className="mb-4 flex flex-wrap items-center gap-2 text-xs text-slate-500"
              >
                <Link href="/" className="hover:text-teal-700">
                  Home
                </Link>
                <span aria-hidden="true">/</span>
                <Link href="/products" className="hover:text-teal-700">
                  Products
                </Link>
                <span aria-hidden="true">/</span>
                <span aria-current="page" className="text-slate-900">
                  {product.name}
                </span>
              </nav>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.08fr_1fr] lg:items-start">
                {/* Sticky 1:1 Square Image Gallery */}
                <div className="relative z-20 min-w-0 space-y-3 lg:sticky lg:top-28 lg:self-start">
                  <div
                    ref={galleryRef}
                    className="relative aspect-square w-full rounded-2xl border border-slate-100 bg-[#F7F8F9]"
                  >
                    <button
                      type="button"
                      aria-label="Share product"
                      title="Copy product link"
                      onClick={() => {
                        if (typeof navigator !== "undefined" && navigator.clipboard) {
                          void navigator.clipboard.writeText(window.location.href);
                        }
                      }}
                      className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-slate-700 shadow-sm transition hover:bg-white"
                    >
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className="h-4 w-4" aria-hidden="true">
                        <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
                        <polyline points="16 6 12 2 8 6" />
                        <line x1="12" y1="2" x2="12" y2="15" />
                      </svg>
                    </button>
                    {activeImage || activeVideo ? (
                      <>
                        {activeVideo ? (
                          <ProductVideoPlayer
                            url={activeVideo.url}
                            title={`${product.name} video`}
                            className="h-full w-full bg-black object-contain"
                          />
                        ) : (
                          <ZoomableProductImage
                            image={activeImage}
                            fallbackAlt={product.name}
                            onOpen={() => setLightboxOpen(true)}
                            className="h-full w-full object-contain p-4 mix-blend-multiply sm:p-6"
                          />
                        )}
                        {mediaCount > 1 && (
                          <>
                            <button
                              type="button"
                              aria-label="Previous"
                              onClick={() =>
                                setActiveMediaIdx((prev) =>
                                  prev === 0 ? mediaCount - 1 : prev - 1
                                )
                              }
                              className="absolute left-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-base font-bold text-slate-800 shadow-sm hover:bg-white"
                            >
                              ‹
                            </button>
                            <button
                              type="button"
                              aria-label="Next"
                              onClick={() =>
                                setActiveMediaIdx((prev) =>
                                  prev === mediaCount - 1 ? 0 : prev + 1
                                )
                              }
                              className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-slate-200 bg-white/95 text-base font-bold text-slate-800 shadow-sm hover:bg-white"
                            >
                              ›
                            </button>
                            <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-slate-900/75 px-2.5 py-0.5 text-[11px] font-medium text-white">
                              {activeMediaIdx + 1} / {mediaCount}
                            </span>
                          </>
                        )}
                      </>
                    ) : (
                      <div className="flex h-full items-center justify-center text-sm text-slate-400">
                        No Product Image
                      </div>
                    )}
                  </div>

                  {mediaCount > 1 && (
                    <div className="flex flex-nowrap items-center gap-2 overflow-x-auto pb-1">
                      {product.images.map((img, idx) => (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() => setActiveMediaIdx(idx)}
                          className={`h-14 w-14 flex-shrink-0 overflow-hidden rounded-xl border-2 bg-[#F7F8F9] p-1 transition sm:h-16 sm:w-16 ${
                            idx === activeMediaIdx
                              ? "border-teal-700 ring-2 ring-teal-200"
                              : "border-slate-200 hover:border-teal-500"
                          }`}
                        >
                          <img
                            src={productImageUrl(img.url)}
                            alt={img.altText ?? product.name}
                            {...protectedImageProps}
                            className="protected-img h-full w-full object-contain mix-blend-multiply"
                          />
                        </button>
                      ))}
                      {videos.map((video, videoIdx) => {
                        const idx = images.length + videoIdx;
                        return (
                          <button
                            key={video.id}
                            type="button"
                            aria-label={`Play video ${videoIdx + 1}`}
                            onClick={() => setActiveMediaIdx(idx)}
                            className={`h-14 w-14 flex-shrink-0 overflow-hidden rounded-xl border-2 p-0.5 transition sm:h-16 sm:w-16 ${
                              idx === activeMediaIdx
                                ? "border-teal-700 ring-2 ring-teal-200"
                                : "border-slate-200 hover:border-teal-500"
                            }`}
                          >
                            <ProductVideoThumb url={video.url} />
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Right Column: Amazon-style Buy Card + Customers Say */}
                <div className="min-w-0 space-y-4">
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    {product.brand && (
                      <Link
                        href={`/products?brandSlug=${encodeURIComponent(product.brand.slug)}`}
                        className="text-xs font-semibold text-teal-700 hover:underline"
                      >
                        {product.brand.name}
                      </Link>
                    )}
                    <h1 className="mt-1 text-lg font-medium leading-snug text-slate-900 [overflow-wrap:anywhere] sm:text-[20px]">
                      {product.name}
                    </h1>

                    {reviews.length > 0 && (() => {
                      const avg = (
                        reviews.reduce((sum, r) => sum + r.rating, 0) /
                        reviews.length
                      ).toFixed(1);
                      return (
                        <div className="mt-1.5 flex items-center justify-end gap-1.5 text-xs">
                          <span className="font-semibold text-slate-800">{avg}</span>
                          <span className="text-amber-500">
                            {"★".repeat(Math.round(Number(avg)))}
                            {"☆".repeat(5 - Math.round(Number(avg)))}
                          </span>
                          <a
                            href="#reviews-section"
                            className="text-teal-700 hover:underline"
                          >
                            ({reviews.length})
                          </a>
                        </div>
                      );
                    })()}

                    <div className="mt-3 flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                      {discountPct > 0 && (
                        <span className="text-2xl font-normal text-[#CC0C39]">
                          -{discountPct}%
                        </span>
                      )}
                      {(() => {
                        const [whole, dec = "00"] = activePrice.toFixed(2).split(".");
                        return (
                          <span className="inline-flex items-start font-semibold leading-none text-slate-900">
                            <span className="mt-0.5 text-xs">₹</span>
                            <span className="text-[28px] tracking-tight">
                              {Number(whole).toLocaleString("en-IN")}
                            </span>
                            <span className="mt-0.5 text-xs">{dec}</span>
                          </span>
                        );
                      })()}
                      {mrpPrice > activePrice && (
                        <span className="text-xs text-slate-500">
                          M.R.P.:{" "}
                          <span className="line-through">
                            {formatINR(mrpPrice)}
                          </span>
                        </span>
                      )}
                      <span className="text-xs text-slate-500">
                        + {Number(product.taxRate)}% GST
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-slate-700">
                      <span className="font-semibold">FREE delivery</span>{" "}
                      {product.shippingInfo || "on orders over ₹499 · Pan-India"}
                    </p>

                    {(product.quantityDiscounts?.length ?? 0) > 0 && (
                      <div className="mt-3">
                        <QuantityDiscountTable
                          tiers={product.quantityDiscounts ?? []}
                          unitPrice={activePrice}
                          quantity={shownQuantity}
                          onPick={changeQuantity}
                        />
                      </div>
                    )}

                    <p
                      className={`mt-2 text-sm font-semibold ${
                        isAvailable ? "text-[#007600]" : "text-red-600"
                      }`}
                    >
                      {isAvailable
                        ? `In stock (${stockQty} available)`
                        : "Out of Stock"}
                    </p>

                  {optionGroups.length > 0 && (
                    <div className="space-y-3 pt-1">
                      {optionGroups.map(({ name: optName, values }) => {
                        const current = String(activeVariant?.options?.[optName] ?? "");
                        return (
                          <div key={optName} className="space-y-1.5">
                            <p className="text-xs text-slate-600">
                              {optName}: <strong className="text-slate-900">{current}</strong>
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {values.map((value) => {
                                const match = pickVariant(optName, value);
                                const selected = value === current;
                                const reachable = matchesOthers(optName, value);
                                return (
                                  <button
                                    key={value}
                                    type="button"
                                    aria-pressed={selected}
                                    onClick={() => {
                                      if (!match) return;
                                      setSelectedVariantId(match.id);
                                      setQuantity(1);
                                      setAddError(null);
                                    }}
                                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                                      selected
                                        ? "border-teal-700 bg-teal-50 text-teal-900 ring-2 ring-teal-200"
                                        : reachable
                                          ? "border-slate-300 bg-white text-slate-800 hover:border-teal-500"
                                          : "border-dashed border-slate-300 bg-white text-slate-400 hover:border-teal-400"
                                    }`}
                                    title={reachable ? undefined : "Changes the other options too"}
                                  >
                                    {value}
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  {optionGroups.length === 0 && product.variants.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <p className="text-xs text-slate-600">
                        Option:{" "}
                        <strong className="text-slate-900">
                          {activeVariant?.name}
                        </strong>
                      </p>
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                        {product.variants.map((variant) => {
                          const isSelected = variant.id === activeVariant?.id;
                          const vPrice = Number(variant.price);
                          const vMrp = Number(variant.compareAtPrice ?? 0);
                          return (
                            <button
                              key={variant.id}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() => {
                                setSelectedVariantId(variant.id);
                                setQuantity(1);
                                setAddError(null);
                              }}
                              className={`overflow-hidden rounded-xl border text-left transition ${
                                isSelected
                                  ? "border-teal-700 ring-2 ring-teal-200"
                                  : "border-slate-300 hover:border-teal-500"
                              }`}
                            >
                              <div
                                className={`border-b px-2.5 py-1.5 text-xs font-semibold [overflow-wrap:anywhere] ${
                                  isSelected
                                    ? "border-teal-200 bg-teal-50 text-teal-900"
                                    : "border-slate-200 bg-slate-50 text-slate-800"
                                }`}
                              >
                                {variant.name}
                              </div>
                              <div className="bg-white px-2.5 py-1.5">
                                <p className="text-xs font-bold text-slate-900">
                                  {formatINR(vPrice)}
                                </p>
                                {vMrp > vPrice && (
                                  <p className="text-[11px] text-slate-400 line-through">
                                    {formatINR(vMrp)}
                                  </p>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Quantity & Actions */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-2 sm:gap-3">
                    <QuantityStepper
                      value={shownQuantity}
                      max={Math.min(99, Math.max(1, stockQty))}
                      disabled={!isAvailable}
                      onChange={changeQuantity}
                    />

                    {inCart ? (
                      <Link
                        href="/cart"
                        className="btn-secondary min-w-[7.5rem] flex-1 justify-center sm:flex-none"
                      >
                        ✓ In Cart · View
                      </Link>
                    ) : (
                      <button
                        type="button"
                        disabled={!isAvailable || adding}
                        onClick={() => handleAddToCart(false)}
                        className="btn-secondary min-w-[7.5rem] flex-1 justify-center sm:flex-none"
                      >
                        Add to Cart
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={!isAvailable || adding}
                      onClick={() => (inCart ? router.push("/cart") : handleAddToCart(true))}
                      className="btn-primary min-w-[7.5rem] flex-1 justify-center px-7 sm:flex-none"
                    >
                      Buy Now
                    </button>
                  </div>

                  {addedBanner && (
                    <p role="status" className="alert-success">
                      Added to cart.{" "}
                      <Link href="/cart" className="underline">
                        View cart
                      </Link>
                    </p>
                  )}
                  {addError && (
                    <p role="alert" className="alert-error">
                      {addError}
                    </p>
                  )}

                  {(() => {
                    const descLines = product.description
                      ? product.description
                          .split(/\r?\n/)
                          .map((line) => line.replace(/^[•\-*]\s*/, "").trim())
                          .filter(Boolean)
                      : [];
                    const bullets =
                      (product.highlights?.length ?? 0) > 0
                        ? product.highlights!.slice(0, 5)
                        : descLines.slice(0, 5);
                    if (bullets.length === 0) return null;
                    return (
                      <ul className="mt-4 list-disc space-y-1.5 border-t border-slate-100 pl-5 pt-3 text-[13px] leading-relaxed text-slate-700">
                        {bullets.map((point, idx) => (
                          <li key={idx}>{point}</li>
                        ))}
                      </ul>
                    );
                  })()}

                  {((product.manufacturerImages?.length ?? 0) > 0 ||
                    product.specifications.length > 0) && (
                    <div className="mt-4 border-t border-slate-200 pt-3">
                      <a
                        href={
                          (product.manufacturerImages?.length ?? 0) > 0
                            ? "#a-plus-content"
                            : "#product-specs-section"
                        }
                        onClick={(e) => {
                          e.preventDefault();
                          const targetId =
                            (product.manufacturerImages?.length ?? 0) > 0
                              ? "a-plus-content"
                              : "product-specs-section";
                          document
                            .getElementById(targetId)
                            ?.scrollIntoView({
                              behavior: "smooth",
                              block: "start",
                            });
                        }}
                        className="flex items-center justify-between text-sm font-medium text-slate-800 transition hover:text-teal-700"
                      >
                        <span>See all details</span>
                        <span aria-hidden="true" className="text-slate-500">
                          ›
                        </span>
                      </a>
                    </div>
                  )}

                  {product.warranty && (
                    <div className="mt-3 rounded-xl border border-teal-100 bg-teal-50/60 p-3 text-xs text-slate-700">
                      <strong>Warranty:</strong>{" "}
                      {product.warranty.durationMonths} months (
                      {product.warranty.warrantyType})
                    </div>
                  )}

                  {product.documents.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      <p className="text-xs font-semibold uppercase text-slate-500">
                        Product Documents
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {product.documents.map((doc) => (
                          <a
                            key={doc.id}
                            href={doc.fileUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-teal-700 [overflow-wrap:anywhere] hover:bg-slate-50"
                          >
                            {doc.title} ({doc.documentType})
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                  </div>

                  {/* Customers say & filterable review cards (Amazon-style right column card) */}
                  {reviews.length > 0 && (() => {
                    const filtered =
                      reviewFilter === "5"
                        ? reviews.filter((r) => r.rating === 5)
                        : reviewFilter === "1"
                          ? reviews.filter((r) => r.rating === 1)
                          : reviews;
                    const shown = (filtered.length > 0 ? filtered : reviews).slice(0, 2);
                    return (
                      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                        <h2 className="text-base font-bold text-slate-900">
                          Customers say
                        </h2>
                        <p className="mt-1 text-xs text-slate-600">
                          Verified customer feedback from {reviews.length}{" "}
                          {reviews.length === 1 ? "review" : "reviews"}.
                        </p>

                        <div className="mt-3">
                          <p className="text-xs font-semibold text-slate-800">
                            Filter reviews by
                          </p>
                          <div className="mt-2 flex flex-wrap gap-2">
                            {[
                              { id: "top" as const, label: "Top reviews" },
                              { id: "5" as const, label: "5-star reviews" },
                              { id: "1" as const, label: "1-star reviews" },
                            ].map((chip) => (
                              <button
                                key={chip.id}
                                type="button"
                                onClick={() => setReviewFilter(chip.id)}
                                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                                  reviewFilter === chip.id
                                    ? "border border-teal-700 bg-teal-50 text-teal-800"
                                    : "border border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                                }`}
                              >
                                {chip.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div className="mt-3 grid gap-3 sm:grid-cols-2">
                          {shown.map((rev) => (
                            <div
                              key={rev.id}
                              className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                                <span className="truncate font-semibold text-slate-800">
                                  {rev.user?.firstName || "Customer"}
                                </span>
                                <span>
                                  {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                                    day: "numeric",
                                    month: "short",
                                  })}
                                </span>
                              </div>
                              <div className="mt-1 flex items-center gap-1.5">
                                <span className="text-amber-500">
                                  {"★".repeat(rev.rating)}
                                  {"☆".repeat(5 - rev.rating)}
                                </span>
                                {rev.isVerifiedPurchase && (
                                  <span className="text-[10px] font-semibold text-[#C45500]">
                                    Verified Purchase
                                  </span>
                                )}
                              </div>
                              {rev.title && (
                                <p className="mt-1 line-clamp-1 font-bold text-slate-900">
                                  {rev.title}
                                </p>
                              )}
                              {rev.comment && (
                                <p className="mt-0.5 line-clamp-2 text-slate-600">
                                  {rev.comment}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>

                        <div className="mt-4 border-t border-slate-200 pt-3">
                          <a
                            href="#reviews-section"
                            onClick={(e) => {
                              e.preventDefault();
                              document
                                .getElementById("reviews-section")
                                ?.scrollIntoView({
                                  behavior: "smooth",
                                  block: "start",
                                });
                            }}
                            className="flex items-center justify-between text-sm font-medium text-slate-800 transition hover:text-teal-700"
                          >
                            <span>See all customer reviews</span>
                            <span aria-hidden="true" className="text-slate-500">
                              ›
                            </span>
                          </a>
                        </div>
                      </div>
                    );
                  })()}

                  {/* At a glance Card (Amazon-style right column summary) */}
                  {(product.specifications.length > 0 ||
                    (product.manufacturerImages?.length ?? 0) > 0) && (
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <h2 className="text-base font-bold text-slate-900">
                        At a glance
                      </h2>
                      {product.specifications.length >= 2 && (
                        <div className="mt-3 grid grid-cols-2 gap-2.5">
                          {product.specifications.slice(0, 2).map((spec) => (
                            <div
                              key={spec.id}
                              className="rounded-lg bg-slate-100/80 px-3 py-2 text-center"
                            >
                              <p className="truncate text-xs font-bold text-slate-900">
                                {spec.value}
                                {spec.unit ? ` ${spec.unit}` : ""}
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-slate-500">
                                {spec.label}
                              </p>
                            </div>
                          ))}
                        </div>
                      )}
                      {product.specifications.length > 2 && (
                        <dl className="mt-3 space-y-2 text-xs">
                          {product.specifications.slice(2, 5).map((spec) => (
                            <div
                              key={spec.id}
                              className="grid grid-cols-[120px_1fr] gap-2"
                            >
                              <dt className="font-semibold text-slate-700">
                                {spec.label}
                              </dt>
                              <dd className="text-slate-800 [overflow-wrap:anywhere]">
                                {spec.value}
                                {spec.unit ? ` ${spec.unit}` : ""}
                              </dd>
                            </div>
                          ))}
                        </dl>
                      )}
                      <div className="mt-4 border-t border-slate-200 pt-3">
                        <a
                          href={
                            (product.manufacturerImages?.length ?? 0) > 0
                              ? "#a-plus-content"
                              : "#product-specs-section"
                          }
                          onClick={(e) => {
                            e.preventDefault();
                            const targetId =
                              (product.manufacturerImages?.length ?? 0) > 0
                                ? "a-plus-content"
                                : "product-specs-section";
                            document
                              .getElementById(targetId)
                              ?.scrollIntoView({
                                behavior: "smooth",
                                block: "start",
                              });
                          }}
                          className="flex items-center justify-between text-sm font-medium text-slate-800 transition hover:text-teal-700"
                        >
                          <span>See full product description</span>
                          <span aria-hidden="true" className="text-slate-500">
                            ›
                          </span>
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {product.specifications.length > 0 && (
              <section
                id="product-specs-section"
                className="card scroll-mt-28 p-4 sm:p-6"
              >
                <h2 className="text-lg font-bold text-slate-900">
                  Technical Specifications
                </h2>
                <dl className="mt-4 divide-y divide-slate-100 text-sm">
                  {product.specifications.map((spec) => (
                    <div key={spec.id} className="grid grid-cols-2 gap-x-3 py-2">
                      <dt className="text-slate-500 [overflow-wrap:anywhere]">{spec.label}</dt>
                      <dd className="font-medium text-slate-900 [overflow-wrap:anywhere]">
                        {spec.value}
                        {spec.unit ? ` ${spec.unit}` : ""}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {(product.manufacturerImages?.length ?? 0) > 0 && (
              <section
                id="a-plus-content"
                className="card scroll-mt-28 overflow-hidden p-0"
              >
                {/* Full-width photos stacked like Amazon's A+ content */}
                <div className="flex w-full flex-col">
                  {product.manufacturerImages!.map((img, idx) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      key={`${img.url}-${idx}`}
                      src={productImageUrl(img.url)}
                      alt={img.altText || `${product.name} – picture ${idx + 1}`}
                      loading="lazy"
                      {...protectedImageProps}
                      className="protected-img block h-auto w-full"
                    />
                  ))}
                </div>
              </section>
            )}

            <div id="reviews-section" className="scroll-mt-28">
              <ProductReviews slug={product.slug} />
            </div>

            {related.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-lg font-bold text-slate-900">
                  Related Products
                </h2>
                <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 2xl:grid-cols-5">
                  {related.map((item) => (
                    <ProductCard key={item.id} product={item} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </Container>
      {lightboxOpen && product && product.images.length > 0 && (
        <ProductImageLightbox
          images={product.images}
          index={Math.min(activeMediaIdx, product.images.length - 1)}
          fallbackAlt={product.name}
          onClose={() => setLightboxOpen(false)}
          onIndexChange={setActiveMediaIdx}
        />
      )}
      <SiteFooter />
    </div>
  );
}

/** "Buy more, save more": the product's quantity discount tiers, with the
 *  price per unit at each and the tier the chosen quantity has reached. */
function QuantityDiscountTable({
  tiers,
  unitPrice,
  quantity,
  onPick,
}: {
  tiers: Array<{ minQuantity: number; discountPercent: string | number }>;
  unitPrice: number;
  quantity: number;
  onPick: (quantity: number) => void;
}) {
  const sorted = [...tiers].sort((a, b) => a.minQuantity - b.minQuantity);
  const reached = sorted.filter((t) => quantity >= t.minQuantity).pop();
  const next = sorted.find((t) => quantity < t.minQuantity);
  return (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3">
      <p className="text-xs font-bold uppercase tracking-wide text-emerald-800">
        Buy more, save more
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {sorted.map((t) => {
          const pct = Number(t.discountPercent);
          const each = Math.round(unitPrice * (1 - pct / 100) * 100) / 100;
          const active = reached?.minQuantity === t.minQuantity;
          return (
            <button
              key={t.minQuantity}
              type="button"
              onClick={() => onPick(t.minQuantity)}
              className={`min-w-[96px] rounded-lg border px-3 py-2 text-left transition ${
                active
                  ? "border-emerald-600 bg-white ring-2 ring-emerald-200"
                  : "border-emerald-200 bg-white/70 hover:border-emerald-400"
              }`}
            >
              <span className="block text-[11px] font-semibold text-slate-600">
                {t.minQuantity}+ pieces
              </span>
              <span className="block text-sm font-bold text-slate-900">
                {formatINR(each)} <span className="text-[11px] font-medium text-slate-500">each</span>
              </span>
              <span className="block text-[11px] font-bold text-emerald-700">{pct}% off</span>
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-[11px] text-slate-600">
        {reached
          ? `${Number(reached.discountPercent)}% off applied for ${quantity} pieces.`
          : ""}
        {next
          ? ` Add ${next.minQuantity - quantity} more to save ${Number(next.discountPercent)}%.`
          : ""}
        {" "}Discount applies per style in the cart.
      </p>
    </div>
  );
}
