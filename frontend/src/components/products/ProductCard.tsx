"use client";

import Link from "next/link";
import { useStorefront } from "@/store";
import { formatINR } from "@/utils";

export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  basePrice: string;
  compareAtPrice?: string | null;
  brand?: { name: string } | null;
  images?: Array<{ url: string; altText?: string | null }>;
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const { toggleWishlist, isInWishlist, toggleCompare, isInCompare } =
    useStorefront();
  const inWishlist = isInWishlist(product.id);
  const inCompare = isInCompare(product.id);
  const imageUrl = product.images?.[0]?.url ?? null;
  const priceNum = Number(product.basePrice);
  const mrpNum = product.compareAtPrice ? Number(product.compareAtPrice) : 0;
  const discountPct =
    mrpNum > priceNum ? Math.round(((mrpNum - priceNum) / mrpNum) * 100) : 0;

  return (
    <div
      data-reveal
      className="card card-glow group flex min-w-0 flex-col justify-between p-2.5 hover:-translate-y-1.5 hover:border-teal-400/60 sm:p-4"
    >
      <div>
        <div className="card-shine relative mb-2.5 overflow-hidden sm:mb-3.5 rounded-xl bg-gradient-to-b from-slate-50 to-teal-50/60">
          <Link href={`/products/${product.slug}`} className="block">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={product.name}
                className="h-32 w-full object-contain p-2 mix-blend-multiply sm:h-44 sm:p-3 transition duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-32 items-center justify-center text-xs sm:h-44 text-slate-400">
                No Image
              </div>
            )}
          </Link>

          {discountPct > 0 && (
            <span className="absolute left-1.5 top-1.5 rounded-full bg-teal-700 px-2 py-0.5 text-[10px] sm:left-2.5 sm:top-2.5 sm:px-2.5 sm:py-1 font-bold text-white">
              {discountPct}% OFF
            </span>
          )}

          <button
            type="button"
            onClick={() =>
              toggleWishlist({
                id: product.id,
                name: product.name,
                slug: product.slug,
                basePrice: product.basePrice,
                compareAtPrice: product.compareAtPrice ?? null,
                imageUrl,
                brandName: product.brand?.name ?? null,
              })
            }
            className={`absolute right-1.5 top-1.5 z-10 flex h-7 w-7 active:scale-90 sm:right-2.5 sm:top-2.5 sm:h-8 sm:w-8 items-center justify-center rounded-full border bg-white text-sm shadow-sm transition ${
              inWishlist
                ? "animate-heart-pop border-red-200 text-red-600"
                : "border-slate-200 text-slate-500 hover:text-slate-900"
            }`}
            aria-pressed={inWishlist}
            aria-label={`${inWishlist ? "Remove" : "Add"} ${product.name} ${inWishlist ? "from" : "to"} wishlist`}
          >
            {inWishlist ? "♥" : "♡"}
          </button>
        </div>

        <p className="truncate text-[10px] font-bold uppercase tracking-wider text-teal-700 sm:text-[11px]">
          {product.brand?.name ?? "Electrical"}
        </p>
        <Link
          href={`/products/${product.slug}`}
          className="mt-1 line-clamp-2 text-[13px] font-semibold leading-snug sm:text-sm text-slate-900 hover:text-teal-700"
        >
          {product.name}
        </Link>
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t sm:mt-4 sm:gap-2 border-slate-100 pt-3">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-base font-extrabold tracking-tight sm:text-lg text-slate-900">
            {formatINR(product.basePrice)}
          </span>
          {product.compareAtPrice && mrpNum > priceNum && (
            <span className="text-xs text-slate-400 line-through">
              {formatINR(product.compareAtPrice)}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => toggleCompare(product.id)}
          aria-pressed={inCompare}
          className={`rounded-full border px-2 py-1 text-[10px] font-semibold sm:px-2.5 sm:text-[11px] transition ${
            inCompare
              ? "border-teal-700 bg-teal-50 text-teal-800"
              : "border-slate-200 text-slate-600 hover:bg-slate-50"
          }`}
        >
          {inCompare ? "✓ Compare" : "+ Compare"}
        </button>
      </div>
    </div>
  );
}
