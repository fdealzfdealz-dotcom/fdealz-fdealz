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
    ])
      .then(([prodRes, relRes]) => {
        const loaded = prodRes.data ?? null;
        setProduct(loaded);
        setRelated(relRes.data ?? []);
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
              <div className="card grid grid-cols-1 gap-6 p-3.5 sm:gap-8 sm:p-7 lg:grid-cols-2">
                {/* Sticky Image Gallery */}
                <div className="min-w-0 space-y-3 lg:sticky lg:top-32 lg:self-start">
                  <div ref={galleryRef} className="relative overflow-hidden rounded-2xl border border-slate-100 bg-gradient-to-b from-slate-50 to-teal-50/60">
                    {activeImage || activeVideo ? (
                      <>
                        {activeVideo ? (
                          <ProductVideoPlayer
                            url={activeVideo.url}
                            title={`${product.name} video`}
                            className="h-64 w-full bg-black object-contain sm:h-[440px]"
                          />
                        ) : (
                          <ZoomableProductImage
                            image={activeImage}
                            fallbackAlt={product.name}
                            onOpen={() => setLightboxOpen(true)}
                            className="h-64 w-full object-contain p-3 mix-blend-multiply sm:h-[440px] sm:p-5"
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
                              className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-slate-200 bg-white/90 px-2.5 py-1 text-sm font-bold text-slate-800 shadow-sm hover:bg-white"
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
                              className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-slate-200 bg-white/90 px-2.5 py-1 text-sm font-bold text-slate-800 shadow-sm hover:bg-white"
                            >
                              ›
                            </button>
                            <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-slate-900/75 px-2.5 py-0.5 text-[11px] font-medium text-white">
                              {activeMediaIdx + 1} / {mediaCount}
                            </span>
                          </>
                        )}
                      </>
                    ) : (
                      <div className="flex h-96 items-center justify-center text-sm text-slate-400">
                        No Product Image
                      </div>
                    )}
                  </div>

                  {mediaCount > 1 && (
                    <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1">
                      {product.images.map((img, idx) => (
                        <button
                          key={img.id}
                          type="button"
                          onClick={() => setActiveMediaIdx(idx)}
                          className={`h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg border-2 p-0.5 transition sm:h-14 sm:w-14 ${
                            idx === activeMediaIdx
                              ? "border-teal-700 ring-2 ring-teal-200"
                              : "border-slate-200 hover:border-teal-500"
                          }`}
                        >
                          <img
                            src={productImageUrl(img.url)}
                            alt={img.altText ?? product.name}
                            {...protectedImageProps}
                            className="protected-img h-full w-full object-contain"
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
                            className={`h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg border-2 p-0.5 transition sm:h-14 sm:w-14 ${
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

                {/* Product Details */}
                <div className="min-w-0 space-y-4">
                  {product.brand && (
                    <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                      {product.brand.name}
                    </p>
                  )}
                  <h1 className="text-xl font-extrabold leading-snug tracking-tight text-slate-900 [overflow-wrap:anywhere] sm:text-2xl md:text-3xl">
                    {product.name}
                  </h1>

                  {product.shortDescription && (
                    <p className="text-sm leading-relaxed text-slate-600">
                      {product.shortDescription}
                    </p>
                  )}

                  <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                    <span className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
                      {formatINR(activePrice)}
                    </span>
                    {mrpPrice > activePrice && (
                      <span className="text-base text-slate-400 line-through">
                        MRP {formatINR(mrpPrice)}
                      </span>
                    )}
                    {discountPct > 0 && (
                      <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800">
                        Save {discountPct}%
                      </span>
                    )}
                    <span className="text-xs text-slate-500">
                      + {Number(product.taxRate)}% GST
                    </span>
                  </div>

                  {(product.quantityDiscounts?.length ?? 0) > 0 && (
                    <QuantityDiscountTable
                      tiers={product.quantityDiscounts ?? []}
                      unitPrice={activePrice}
                      quantity={shownQuantity}
                      onPick={changeQuantity}
                    />
                  )}

                  <p
                    className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
                      isAvailable
                        ? "bg-emerald-50 text-emerald-800"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {isAvailable
                      ? `In Stock (${stockQty} available)`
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

                  {(product.highlights?.length ?? 0) > 0 && (
                    <div className="border-t border-slate-100 pt-4">
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-teal-700">
                        Key Highlights
                      </p>
                      <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700">
                        {product.highlights!.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {product.description && (
                    <ul className="list-disc space-y-1.5 border-t border-slate-100 pl-5 pt-4 text-sm leading-relaxed text-slate-600">
                      {product.description
                        .split(/\r?\n/)
                        .map((line) => line.replace(/^[•\-*]\s*/, "").trim())
                        .filter(Boolean)
                        .map((point, idx) => (
                          <li key={idx}>{point}</li>
                        ))}
                    </ul>
                  )}

                  {(product.manufacturerImages?.length ?? 0) > 0 && (
                    <div>
                      <a
                        href="#a-plus-content"
                        onClick={(e) => {
                          e.preventDefault();
                          document
                            .getElementById("a-plus-content")
                            ?.scrollIntoView({
                              behavior: "smooth",
                              block: "start",
                            });
                        }}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 transition hover:text-teal-900 hover:underline"
                      >
                        <span>›</span>
                        <span>See more details</span>
                      </a>
                    </div>
                  )}

                  {product.warranty && (
                    <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-3.5 text-xs text-slate-700">
                      <strong>Warranty:</strong>{" "}
                      {product.warranty.durationMonths} months (
                      {product.warranty.warrantyType})
                    </div>
                  )}

                  {product.documents.length > 0 && (
                    <div className="space-y-1.5 pt-2">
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
              </div>
            </div>

            {product.specifications.length > 0 && (
              <section className="card p-4 sm:p-6">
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

            <ProductReviews slug={product.slug} />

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
