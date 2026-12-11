"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Container } from "@/components";
import { trackAnalyticsEvent } from "@/components/analytics/GoogleAnalytics";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ProductCard } from "@/components/products/ProductCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { ApiClientError, cartService, productService } from "@/services";
import { useStorefront } from "@/store";
import type { ProductDetail } from "@/types";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();
  const slug = params?.slug ?? "";
  const { addToCart, recordRecentlyViewed } = useStorefront();

  const [product, setProduct] = useState<ProductDetail | null>(null);
  const [related, setRelated] = useState<ProductDetail[]>([]);
  const [selectedVariantId, setSelectedVariantId] = useState<string>("");
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [addedBanner, setAddedBanner] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    setLoading(true);
    setError(null);
    setActiveImageIdx(0);
    setQuantity(1);

    Promise.all([
      productService.getBySlug(slug),
      productService.getRelated(slug).catch(() => ({ data: [] as ProductDetail[] })),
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

  const activeVariant =
    product?.variants.find((v) => v.id === selectedVariantId) ??
    product?.variants[0];

  const stockQty = activeVariant?.inventory?.quantityOnHand ?? 0;
  const isAvailable = stockQty > 0;
  const activePrice = Number(activeVariant?.price ?? product?.basePrice ?? 0);
  const mrpPrice = product?.compareAtPrice ? Number(product.compareAtPrice) : 0;
  const discountPct =
    mrpPrice > activePrice
      ? Math.round(((mrpPrice - activePrice) / mrpPrice) * 100)
      : 0;

  async function handleAddToCart(redirectToCart = false) {
    if (!product || !activeVariant) return;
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
    try {
      await cartService.addItem(activeVariant.id, quantity);
    } catch {
      // Fallback localStorage cart will sync on /cart visit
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
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <Container className="max-w-7xl py-8">
        {loading ? (
          <p className="text-sm text-slate-500">Loading product...</p>
        ) : error || !product ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
            <h1 className="text-lg font-semibold text-slate-900">
              Product Not Found
            </h1>
            <p className="mt-1 text-sm text-slate-600">{error}</p>
          </div>
        ) : (
          <div className="space-y-10">
            <JsonLd
              data={{
                "@context": "https://schema.org",
                "@type": "Product",
                name: product.name,
                sku: activeVariant?.sku ?? product.sku,
                description: product.shortDescription || product.description || product.name,
                image: product.images.map((img) => img.url),
                ...(product.brand ? { brand: { "@type": "Brand", name: product.brand.name } } : {}),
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
            <div className="grid gap-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:grid-cols-2">
              {/* Sticky Image Gallery */}
              <div className="space-y-3 lg:sticky lg:top-20 lg:self-start">
                <div className="relative overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                  {product.images[activeImageIdx] ? (
                    <>
                      <img
                        src={product.images[activeImageIdx].url}
                        alt={
                          product.images[activeImageIdx].altText ?? product.name
                        }
                        className="h-96 w-full object-contain p-4"
                      />
                      {product.images.length > 1 && (
                        <>
                          <button
                            type="button"
                            aria-label="Previous image"
                            onClick={() =>
                              setActiveImageIdx((prev) =>
                                prev === 0 ? product.images.length - 1 : prev - 1
                              )
                            }
                            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full border border-slate-200 bg-white/90 px-2.5 py-1 text-sm font-bold text-slate-800 shadow-sm hover:bg-white"
                          >
                            ‹
                          </button>
                          <button
                            type="button"
                            aria-label="Next image"
                            onClick={() =>
                              setActiveImageIdx((prev) =>
                                prev === product.images.length - 1 ? 0 : prev + 1
                              )
                            }
                            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full border border-slate-200 bg-white/90 px-2.5 py-1 text-sm font-bold text-slate-800 shadow-sm hover:bg-white"
                          >
                            ›
                          </button>
                          <span className="absolute bottom-3 right-3 rounded-full bg-slate-900/75 px-2.5 py-0.5 text-[11px] font-medium text-white">
                            {activeImageIdx + 1} / {product.images.length}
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

                {product.images.length > 1 && (
                  <div className="flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-1">
                    {product.images.map((img, idx) => (
                      <button
                        key={img.id}
                        type="button"
                        onClick={() => setActiveImageIdx(idx)}
                        className={`h-12 w-12 flex-shrink-0 overflow-hidden rounded-lg border-2 p-0.5 transition sm:h-14 sm:w-14 ${
                          idx === activeImageIdx
                            ? "border-teal-700 ring-2 ring-teal-200"
                            : "border-slate-200 hover:border-teal-500"
                        }`}
                      >
                        <img
                          src={img.url}
                          alt={img.altText ?? product.name}
                          className="h-full w-full object-contain"
                        />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Details */}
              <div className="space-y-4">
                {product.brand && (
                  <p className="text-xs font-semibold uppercase tracking-wider text-teal-700">
                    {product.brand.name}
                  </p>
                )}
                <h1 className="text-2xl font-bold text-slate-900 md:text-3xl">
                  {product.name}
                </h1>
                <p className="font-mono text-xs text-slate-500">
                  SKU: {activeVariant?.sku ?? product.sku}
                  {product.modelNumber ? ` · Model: ${product.modelNumber}` : ""}
                </p>

                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-3xl font-bold text-slate-900">
                    ₹{activePrice.toFixed(2)}
                  </span>
                  {mrpPrice > activePrice && (
                    <span className="text-base text-slate-400 line-through">
                      MRP ₹{mrpPrice.toFixed(2)}
                    </span>
                  )}
                  {discountPct > 0 && (
                    <span className="rounded bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-800">
                      Save {discountPct}%
                    </span>
                  )}
                  <span className="text-xs text-slate-500">
                    (GST {product.taxRate}%)
                  </span>
                </div>

                <p
                  className={`text-xs font-semibold ${
                    isAvailable ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  {isAvailable
                    ? `In Stock (${stockQty} available)`
                    : "Out of Stock"}
                </p>

                {product.variants.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="text-xs text-slate-600">
                      Style Name:{" "}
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
                            onClick={() => setSelectedVariantId(variant.id)}
                            className={`overflow-hidden rounded-lg border text-left transition ${
                              isSelected
                                ? "border-teal-700 ring-2 ring-teal-200"
                                : "border-slate-300 hover:border-teal-500"
                            }`}
                          >
                            <div
                              className={`border-b px-2.5 py-1.5 text-xs font-semibold ${
                                isSelected
                                  ? "border-teal-200 bg-teal-50 text-teal-900"
                                  : "border-slate-200 bg-slate-50 text-slate-800"
                              }`}
                            >
                              {variant.name}
                            </div>
                            <div className="bg-white px-2.5 py-1.5">
                              <p className="text-xs font-bold text-slate-900">
                                ₹{vPrice.toFixed(2)}
                              </p>
                              {vMrp > vPrice && (
                                <p className="text-[11px] text-slate-400 line-through">
                                  ₹{vMrp.toFixed(2)}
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
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <div className="flex items-center rounded-lg border border-slate-300">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="px-3 py-2 text-sm font-medium"
                    >
                      −
                    </button>
                    <span className="px-3 text-sm font-medium">{quantity}</span>
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => q + 1)}
                      className="px-3 py-2 text-sm font-medium"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => handleAddToCart(false)}
                    className="rounded-lg border border-slate-900 px-5 py-2.5 text-sm font-semibold text-slate-900 hover:bg-slate-50 disabled:opacity-40"
                  >
                    Add to Cart
                  </button>
                  <button
                    type="button"
                    disabled={!isAvailable}
                    onClick={() => handleAddToCart(true)}
                    className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-40"
                  >
                    Buy Now
                  </button>
                </div>

                {addedBanner && (
                  <p className="text-xs font-medium text-emerald-700">
                    Added to cart!
                  </p>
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

                {product.warranty && (
                  <div className="rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
                    <strong>Warranty:</strong> {product.warranty.durationMonths}{" "}
                    months ({product.warranty.warrantyType})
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
                          className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-teal-700 hover:bg-slate-50"
                        >
                          {doc.title} ({doc.documentType})
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {product.specifications.length > 0 && (
              <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-base font-semibold text-slate-900">
                  Technical Specifications
                </h2>
                <dl className="mt-4 divide-y divide-slate-100 text-sm">
                  {product.specifications.map((spec) => (
                    <div key={spec.id} className="grid grid-cols-2 py-2">
                      <dt className="text-slate-500">{spec.label}</dt>
                      <dd className="font-medium text-slate-900">
                        {spec.value}
                        {spec.unit ? ` ${spec.unit}` : ""}
                      </dd>
                    </div>
                  ))}
                </dl>
              </section>
            )}

            {related.length > 0 && (
              <section className="space-y-4">
                <h2 className="text-lg font-bold text-slate-900">
                  Related Products
                </h2>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {related.map((item) => (
                    <ProductCard key={item.id} product={item} />
                  ))}
                </div>
              </section>
            )}
          </div>
        )}
      </Container>
      <SiteFooter />
    </div>
  );
}
