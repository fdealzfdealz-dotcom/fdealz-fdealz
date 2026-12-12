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
    <div className="card group flex flex-col justify-between p-4 transition duration-300 hover:-translate-y-1 hover:border-teal-400/60 hover:shadow-xl">
      <div>
        <div className="relative mb-3.5 overflow-hidden rounded-xl bg-gradient-to-b from-slate-50 to-teal-50/60">
          <Link href={`/products/${product.slug}`} className="block">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={product.name}
                className="h-44 w-full object-contain p-3 mix-blend-multiply transition duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-44 items-center justify-center text-xs text-slate-400">
                No Image
              </div>
            )}
          </Link>

          {discountPct > 0 && (
            <span className="absolute left-2.5 top-2.5 rounded-full bg-teal-700 px-2.5 py-1 text-[10px] font-bold text-white">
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
            className={`absolute right-2.5 top-2.5 flex h-8 w-8 items-center justify-center rounded-full border bg-white text-sm shadow-sm transition ${
              inWishlist
                ? "border-red-200 text-red-600"
                : "border-slate-200 text-slate-500 hover:text-slate-900"
            }`}
            aria-pressed={inWishlist}
            aria-label={`${inWishlist ? "Remove" : "Add"} ${product.name} ${inWishlist ? "from" : "to"} wishlist`}
          >
            {inWishlist ? "♥" : "♡"}
          </button>
        </div>

        <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
          {product.brand?.name ?? "Electrical"}
        </p>
        <Link
          href={`/products/${product.slug}`}
          className="mt-1 line-clamp-2 block text-sm font-semibold text-slate-900 hover:text-teal-700"
        >
          {product.name}
        </Link>
      </div>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-lg font-extrabold tracking-tight text-slate-900">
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
          className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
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
