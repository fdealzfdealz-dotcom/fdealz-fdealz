"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { BrandLogoMark } from "@/components/brand/BrandLogoMark";
import { Container } from "@/components/Container";
import { productService } from "@/services";
import type { Brand, ProductDetail } from "@/types";
import { formatINR } from "@/utils";
import { productImageUrl } from "@/utils/productImage";

export function FeaturedBrandsShowcase({ brands }: { brands: Brand[] }) {
  const [selectedSlug, setSelectedSlug] = useState<string>(
    brands[0]?.slug ?? ""
  );
  const [productsByBrand, setProductsByBrand] = useState<
    Record<string, ProductDetail[]>
  >({});
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);

  const activeBrand =
    brands.find((b) => b.slug === selectedSlug) ?? brands[0] ?? null;

  useEffect(() => {
    if (!activeBrand) return;
    if (productsByBrand[activeBrand.slug]) return;

    let cancelled = false;
    setLoadingSlug(activeBrand.slug);

    productService
      .listPublic({ brandSlug: activeBrand.slug, limit: 4 })
      .then((res) => {
        if (cancelled) return;
        setProductsByBrand((prev) => ({
          ...prev,
          [activeBrand.slug]: res.data?.items ?? [],
        }));
      })
      .catch(() => {
        if (cancelled) return;
        setProductsByBrand((prev) => ({ ...prev, [activeBrand.slug]: [] }));
      })
      .finally(() => {
        if (!cancelled) setLoadingSlug(null);
      });

    return () => {
      cancelled = true;
    };
  }, [activeBrand, productsByBrand]);

  if (!activeBrand) return null;

  const activeProducts = productsByBrand[activeBrand.slug] ?? [];
  const isLoading =
    loadingSlug === activeBrand.slug && !(activeBrand.slug in productsByBrand);

  const half = Math.ceil(brands.length / 2);
  const rowOne = brands.slice(0, half);
  const rowTwo = brands.length > 2 ? brands.slice(half) : brands;

  const renderCircle = (brand: Brand, keyPrefix: string) => {
    const isSelected = brand.slug === activeBrand.slug;
    return (
      <button
        key={`${keyPrefix}-${brand.id}`}
        type="button"
        onMouseEnter={() => setSelectedSlug(brand.slug)}
        onClick={() => setSelectedSlug(brand.slug)}
        aria-label={`Preview ${brand.name} products`}
        title={brand.name}
        className={`group relative flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-white p-2 shadow-md transition-all duration-300 sm:h-20 sm:w-20 ${
          isSelected
            ? "scale-110 ring-2 ring-teal-600 shadow-teal-900/15"
            : "ring-1 ring-slate-200/90 hover:scale-105 hover:ring-teal-400"
        }`}
      >
        <BrandLogoMark
          slug={brand.slug}
          name={brand.name}
          logoUrl={brand.logoUrl}
        />
      </button>
    );
  };

  return (
    <section>
      <Container className="max-w-7xl">
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-gradient-to-br from-slate-50 via-white to-teal-50/60 p-6 shadow-sm sm:p-8">
          {/* Subtle decorative accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl"
          />

          <div className="relative grid items-center gap-8 lg:grid-cols-12">
            {/* Left Side: Heading + Active Brand Related Products */}
            <div className="space-y-4 lg:col-span-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Authorized Partners
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                  Featured Brands
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Hover or select any brand logo to preview its products.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-sm">
                <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {activeBrand.name}
                    </span>
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                      Selected
                    </span>
                  </div>
                  <Link
                    href={`/products?brandSlug=${encodeURIComponent(activeBrand.slug)}`}
                    className="text-xs font-semibold text-teal-700 hover:text-teal-900"
                  >
                    Shop Brand →
                  </Link>
                </div>

                {isLoading ? (
                  <p className="py-5 text-center text-xs text-slate-500">
                    Loading {activeBrand.name} products...
                  </p>
                ) : activeProducts.length === 0 ? (
                  <div className="py-4 text-center">
                    <p className="text-xs text-slate-500">
                      No products linked to {activeBrand.name} yet.
                    </p>
                    <Link
                      href={`/products?brandSlug=${encodeURIComponent(activeBrand.slug)}`}
                      className="mt-2 inline-block text-xs font-semibold text-teal-700 hover:underline"
                    >
                      Explore Catalog →
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {activeProducts.map((p) => {
                      const thumb = productImageUrl(p.images?.[0]?.url);
                      return (
                        <Link
                          key={p.id}
                          href={`/products/${p.slug}`}
                          className="group flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/70 p-2 transition hover:-translate-y-0.5 hover:border-teal-200 hover:bg-white hover:shadow-sm"
                        >
                          <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-100 bg-white p-1">
                            {thumb ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={thumb}
                                alt=""
                                className="h-full w-full object-contain"
                              />
                            ) : (
                              <span className="text-[10px] text-slate-300">
                                •
                              </span>
                            )}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-semibold text-slate-800 group-hover:text-teal-700">
                              {p.name}
                            </span>
                            <span className="block text-[11px] font-bold text-teal-700">
                              {formatINR(p.basePrice)}
                            </span>
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Right Side: Drifting Circular Brand Logos */}
            <div className="brand-marquee-group space-y-5 overflow-hidden py-3 lg:col-span-7">
              <div className="overflow-hidden py-2">
                <div className="brand-marquee-track gap-5 pr-5">
                  {rowOne.map((b) => renderCircle(b, "r1a"))}
                  {rowOne.map((b) => renderCircle(b, "r1b"))}
                </div>
              </div>
              <div className="overflow-hidden py-2 pl-8">
                <div className="brand-marquee-track-reverse gap-5 pr-5">
                  {rowTwo.map((b) => renderCircle(b, "r2a"))}
                  {rowTwo.map((b) => renderCircle(b, "r2b"))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
