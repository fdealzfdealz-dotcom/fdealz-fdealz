"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Container } from "@/components/Container";
import { productService } from "@/services";
import type { Brand, ProductDetail } from "@/types";
import { formatINR } from "@/utils";
import { productImageUrl } from "@/utils/productImage";

interface CircleBrandStyle {
  circleBg: string;
  textColor: string;
  simpleIcon?: string;
  iconColor?: string;
  shortLabel?: string;
}

const CIRCLE_STYLES: Record<string, CircleBrandStyle> = {
  acer: { circleBg: "#FFFFFF", textColor: "#83B81A", simpleIcon: "acer", iconColor: "83B81A" },
  adata: { circleBg: "#005BAC", textColor: "#FFFFFF", shortLabel: "ADATA" },
  "amazon-basics": { circleBg: "#232F3E", textColor: "#FF9900", simpleIcon: "amazon", iconColor: "FF9900" },
  amd: { circleBg: "#111827", textColor: "#FFFFFF", simpleIcon: "amd", iconColor: "FFFFFF" },
  anker: { circleBg: "#00A9E0", textColor: "#FFFFFF", simpleIcon: "anker", iconColor: "FFFFFF" },
  "ant-esports": { circleBg: "#18181B", textColor: "#EF4444", shortLabel: "ANT" },
  antec: { circleBg: "#0F172A", textColor: "#38BDF8", shortLabel: "Antec" },
  apc: { circleBg: "#D9232A", textColor: "#FFFFFF", simpleIcon: "schneiderelectric", iconColor: "FFFFFF" },
  apple: { circleBg: "#111827", textColor: "#FFFFFF", simpleIcon: "apple", iconColor: "FFFFFF" },
  asrock: { circleBg: "#FFFFFF", textColor: "#15803D", simpleIcon: "asrock", iconColor: "15803D" },
  asus: { circleBg: "#00539B", textColor: "#FFFFFF", simpleIcon: "asus", iconColor: "FFFFFF" },
  benq: { circleBg: "#4A1D96", textColor: "#FFFFFF", simpleIcon: "benq", iconColor: "FFFFFF" },
  boat: { circleBg: "#EF4444", textColor: "#FFFFFF", shortLabel: "boAt" },
  cisco: { circleBg: "#FFFFFF", textColor: "#049FD9", simpleIcon: "cisco", iconColor: "049FD9" },
  corsair: { circleBg: "#111827", textColor: "#FACC15", simpleIcon: "corsair", iconColor: "FACC15" },
  "d-link": { circleBg: "#FFFFFF", textColor: "#0072CE", simpleIcon: "dlink", iconColor: "0072CE" },
  dell: { circleBg: "#007DB8", textColor: "#FFFFFF", simpleIcon: "dell", iconColor: "FFFFFF" },
  epson: { circleBg: "#003399", textColor: "#FFFFFF", simpleIcon: "epson", iconColor: "FFFFFF" },
  fdealz: { circleBg: "#0F766E", textColor: "#FFFFFF", shortLabel: "fDealz" },
  gigabyte: { circleBg: "#EA580C", textColor: "#FFFFFF", simpleIcon: "gigabyte", iconColor: "FFFFFF" },
  hp: { circleBg: "#0096D6", textColor: "#FFFFFF", simpleIcon: "hp", iconColor: "FFFFFF" },
  intel: { circleBg: "#0068B5", textColor: "#FFFFFF", simpleIcon: "intel", iconColor: "FFFFFF" },
  jbl: { circleBg: "#FF4500", textColor: "#FFFFFF", simpleIcon: "jbl", iconColor: "FFFFFF" },
  lenovo: { circleBg: "#E2231A", textColor: "#FFFFFF", simpleIcon: "lenovo", iconColor: "FFFFFF" },
  lg: { circleBg: "#A50034", textColor: "#FFFFFF", simpleIcon: "lg", iconColor: "FFFFFF" },
  logitech: { circleBg: "#0F172A", textColor: "#00B8FC", simpleIcon: "logitech", iconColor: "00B8FC" },
  msi: { circleBg: "#111827", textColor: "#EF4444", simpleIcon: "msi", iconColor: "EF4444" },
  netgear: { circleBg: "#1E293B", textColor: "#38BDF8", simpleIcon: "netgear", iconColor: "38BDF8" },
  nvidia: { circleBg: "#76B900", textColor: "#FFFFFF", simpleIcon: "nvidia", iconColor: "FFFFFF" },
  razer: { circleBg: "#111827", textColor: "#44D62C", simpleIcon: "razer", iconColor: "44D62C" },
  samsung: { circleBg: "#1428A0", textColor: "#FFFFFF", simpleIcon: "samsung", iconColor: "FFFFFF" },
  seagate: { circleBg: "#16A34A", textColor: "#FFFFFF", simpleIcon: "seagate", iconColor: "FFFFFF" },
  sony: { circleBg: "#111827", textColor: "#FFFFFF", simpleIcon: "sony", iconColor: "FFFFFF" },
  "tp-link": { circleBg: "#00A0AF", textColor: "#FFFFFF", simpleIcon: "tplink", iconColor: "FFFFFF" },
  xiaomi: { circleBg: "#FF6900", textColor: "#FFFFFF", simpleIcon: "xiaomi", iconColor: "FFFFFF" },
};

const FALLBACK_PALETTES = [
  { circleBg: "#0F766E", textColor: "#FFFFFF" },
  { circleBg: "#1E293B", textColor: "#38BDF8" },
  { circleBg: "#4F46E5", textColor: "#FFFFFF" },
  { circleBg: "#FFFFFF", textColor: "#0F172A" },
  { circleBg: "#EA580C", textColor: "#FFFFFF" },
  { circleBg: "#111827", textColor: "#3EE8C4" },
];

function BrandCircleInner({
  brand,
  index,
}: {
  brand: Brand;
  index: number;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const style = CIRCLE_STYLES[brand.slug.toLowerCase()];
  const palette = style ?? FALLBACK_PALETTES[index % FALLBACK_PALETTES.length];
  const imgSrc =
    brand.logoUrl ||
    (style?.simpleIcon
      ? `https://cdn.simpleicons.org/${style.simpleIcon}/${style.iconColor ?? "FFFFFF"}`
      : null);

  if (imgSrc && !imgFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imgSrc}
        alt={brand.name}
        loading="lazy"
        onError={() => setImgFailed(true)}
        className="h-8 w-8 object-contain sm:h-9 sm:w-9"
      />
    );
  }

  return (
    <span
      style={{ color: palette.textColor }}
      className="px-1 text-center text-[11px] font-extrabold leading-tight tracking-tight"
    >
      {style?.shortLabel ?? brand.name.split(" ")[0]}
    </span>
  );
}

export function FeaturedBrandsShowcase({ brands }: { brands: Brand[] }) {
  // Prioritize brands like fdealz first so they appear in the visible cluster
  const orderedBrands = useMemo(() => {
    const fdealzIdx = brands.findIndex(
      (b) => b.slug.toLowerCase() === "fdealz"
    );
    if (fdealzIdx <= 0) return brands;
    const copy = [...brands];
    const [fd] = copy.splice(fdealzIdx, 1);
    return [fd, ...copy];
  }, [brands]);

  const [selectedSlug, setSelectedSlug] = useState<string>(
    orderedBrands[0]?.slug ?? ""
  );
  const [hovered, setHovered] = useState(false);
  const [productsByBrand, setProductsByBrand] = useState<
    Record<string, ProductDetail[]>
  >({});
  const [loadingSlug, setLoadingSlug] = useState<string | null>(null);

  const activeBrand =
    orderedBrands.find((b) => b.slug === selectedSlug) ??
    orderedBrands[0] ??
    null;

  // Auto-highlight cycle every 3.5s when user is not hovering
  useEffect(() => {
    if (hovered || orderedBrands.length < 2) return;
    const pool = orderedBrands.slice(0, Math.min(12, orderedBrands.length));
    const timer = setInterval(() => {
      setSelectedSlug((prev) => {
        const idx = pool.findIndex((b) => b.slug === prev);
        return pool[(idx + 1) % pool.length].slug;
      });
    }, 3500);
    return () => clearInterval(timer);
  }, [hovered, orderedBrands]);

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

  const visibleBrands = orderedBrands.slice(0, 21);
  const third = Math.max(1, Math.ceil(visibleBrands.length / 3));
  const rowOne = visibleBrands.slice(0, third);
  const rowTwo =
    visibleBrands.length > third
      ? visibleBrands.slice(third, third * 2)
      : visibleBrands;
  const rowThree =
    visibleBrands.length > third * 2 ? visibleBrands.slice(third * 2) : rowOne;

  const WAVE_OFFSETS = [
    "-translate-y-2",
    "translate-y-2",
    "-translate-y-1",
    "translate-y-3",
    "translate-y-0",
    "-translate-y-3",
    "translate-y-1",
  ];

  const renderCircle = (brand: Brand, index: number, keyPrefix: string) => {
    const isSelected = brand.slug === activeBrand.slug;
    const style = CIRCLE_STYLES[brand.slug.toLowerCase()];
    const bg = brand.logoUrl
      ? "#FFFFFF"
      : (style?.circleBg ??
        FALLBACK_PALETTES[index % FALLBACK_PALETTES.length].circleBg);
    const waveClass = WAVE_OFFSETS[index % WAVE_OFFSETS.length];

    return (
      <div
        key={`${keyPrefix}-${brand.id}`}
        style={{ animationDelay: `${(index % 5) * 0.6}s` }}
        className={`brand-float flex-shrink-0 ${waveClass}`}
      >
        <button
          type="button"
          onMouseEnter={() => setSelectedSlug(brand.slug)}
          onClick={() => setSelectedSlug(brand.slug)}
          aria-label={`Preview ${brand.name} products`}
          title={brand.name}
          style={{ backgroundColor: bg }}
          className={`relative flex h-14 w-14 items-center justify-center rounded-full shadow-lg transition-all duration-300 sm:h-[70px] sm:w-[70px] ${
            isSelected
              ? "z-20 scale-115 ring-[3px] ring-teal-500 ring-offset-2 shadow-teal-900/25"
              : "z-10 ring-1 ring-black/5 hover:z-20 hover:scale-110"
          }`}
        >
          <BrandCircleInner brand={brand} index={index} />
        </button>
      </div>
    );
  };

  return (
    <section>
      <Container className="max-w-7xl">
        <div
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
          className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-gradient-to-br from-slate-50 via-white to-teal-50/40 p-6 shadow-sm sm:p-8"
        >
          {/* Curved Stripe-style diagonal gradient ribbon sweeping across the bottom */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1200 220"
            preserveAspectRatio="none"
            className="pointer-events-none absolute bottom-0 left-0 right-0 h-28 w-full sm:h-36"
          >
            <defs>
              <linearGradient id="brand-ribbon" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#6366f1" stopOpacity="0.45" />
                <stop offset="42%" stopColor="#14b8a6" stopOpacity="0.35" />
                <stop offset="72%" stopColor="#fbbf24" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#f43f5e" stopOpacity="0.45" />
              </linearGradient>
            </defs>
            <path
              d="M0 220 C 320 190, 680 135, 1200 18 L 1200 220 Z"
              fill="url(#brand-ribbon)"
            />
          </svg>

          <div className="relative grid items-center gap-8 lg:grid-cols-12">
            {/* Left Side: Heading + Active Brand Related Products */}
            <div className="space-y-4 lg:col-span-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Authorized Partners
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Move faster with FDealz brands
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                  Hover or click any floating brand circle to preview its
                  related products right here.
                </p>
              </div>

              <div className="rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-sm backdrop-blur-sm">
                <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900">
                      {activeBrand.name}
                    </span>
                    <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                      Highlighted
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

            {/* Right Side: Moving Sloped Organic Brand Circles */}
            <div className="brand-marquee-group relative h-[300px] overflow-hidden sm:h-[340px] lg:col-span-7">
              <div className="-rotate-[15deg] scale-105 space-y-5 py-3">
                <div className="overflow-hidden py-2.5">
                  <div className="brand-marquee-track gap-6 pr-6">
                    {rowOne.map((b, i) => renderCircle(b, i, "r1a"))}
                    {rowOne.map((b, i) => renderCircle(b, i, "r1b"))}
                  </div>
                </div>
                <div className="overflow-hidden py-2.5 pl-10">
                  <div className="brand-marquee-track-reverse gap-6 pr-6">
                    {rowTwo.map((b, i) => renderCircle(b, i + third, "r2a"))}
                    {rowTwo.map((b, i) => renderCircle(b, i + third, "r2b"))}
                  </div>
                </div>
                <div className="overflow-hidden py-2.5 pl-4">
                  <div className="brand-marquee-track gap-6 pr-6">
                    {rowThree.map((b, i) =>
                      renderCircle(b, i + third * 2, "r3a")
                    )}
                    {rowThree.map((b, i) =>
                      renderCircle(b, i + third * 2, "r3b")
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </Container>
    </section>
  );
}
