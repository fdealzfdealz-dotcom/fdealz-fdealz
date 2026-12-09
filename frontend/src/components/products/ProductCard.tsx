"use client";

import Link from "next/link";
import { useStorefront } from "@/store";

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
    <div className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:border-teal-300 hover:shadow-md">
      <div>
        <div className="relative mb-3 overflow-hidden rounded-lg bg-slate-50">
          <Link href={`/products/${product.slug}`} className="block">
            {imageUrl ? (
              <img
                src={imageUrl}
                alt={product.name}
                className="h-44 w-full object-contain p-2 transition group-hover:scale-105"
              />
            ) : (
              <div className="flex h-44 items-center justify-center text-xs text-slate-400">
                No Image
              </div>
            )}
          </Link>

          {discountPct > 0 && (
            <span className="absolute left-2 top-2 rounded bg-teal-700 px-1.5 py-0.5 text-[10px] font-semibold text-white">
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
            className={`absolute right-2 top-2 rounded-full border bg-white/90 px-2 py-1 text-xs shadow-sm ${
              inWishlist
                ? "border-red-200 text-red-600"
                : "border-slate-200 text-slate-500 hover:text-slate-900"
            }`}
            aria-label="Toggle wishlist"
          >
            {inWishlist ? "♥" : "♡"}
          </button>
        </div>

        <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
          {product.brand?.name ?? "Electrical"}
        </p>
        <Link
          href={`/products/${product.slug}`}
          className="mt-1 line-clamp-2 block text-sm font-semibold text-slate-900 hover:text-teal-700"
        >
          {product.name}
        </Link>
      </div>

      <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
        <div className="flex items-baseline gap-2">
          <span className="text-base font-bold text-slate-900">
            ₹{product.basePrice}
          </span>
          {product.compareAtPrice && mrpNum > priceNum && (
            <span className="text-xs text-slate-400 line-through">
              ₹{product.compareAtPrice}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => toggleCompare(product.id)}
          className={`rounded border px-2 py-0.5 text-[11px] font-medium ${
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
