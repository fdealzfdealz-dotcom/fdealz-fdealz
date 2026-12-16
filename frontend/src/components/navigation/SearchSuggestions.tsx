"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { productService } from "@/services";
import type { ProductDetail } from "@/types";
import { formatINR } from "@/utils";

const MAX_SUGGESTIONS = 6;
const TYPING_DELAY_MS = 250;

type Suggestion = Pick<ProductDetail, "id" | "name" | "slug" | "sku" | "basePrice" | "images">;

/**
 * Products matching the search box, updated letter by letter as the shopper
 * types. Waits for a short pause in typing before asking the server.
 */
export function useProductSuggestions(query: string) {
  const term = query.trim();
  const [items, setItems] = useState<Suggestion[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!term) {
      setItems([]);
      setTotal(0);
      setLoading(false);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const timer = setTimeout(() => {
      productService
        .listPublic({ search: term, limit: MAX_SUGGESTIONS })
        .then((res) => {
          if (cancelled) return;
          setItems(res.data?.items ?? []);
          setTotal(res.data?.pagination.total ?? 0);
        })
        .catch(() => {
          if (!cancelled) {
            setItems([]);
            setTotal(0);
          }
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, TYPING_DELAY_MS);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [term]);

  return { term, items, total, loading };
}

/** Dropdown under a search box listing the products that match what is typed. */
export function SearchSuggestions({
  query,
  onSelect,
  className = "",
}: {
  query: string;
  /** Called when the shopper follows a suggestion, e.g. to close the search. */
  onSelect?: () => void;
  className?: string;
}) {
  const { term, items, total, loading } = useProductSuggestions(query);
  if (!term) return null;

  const allResultsHref = `/products?search=${encodeURIComponent(term)}`;

  return (
    <div
      role="listbox"
      aria-label="Matching products"
      className={`z-50 overflow-hidden rounded-2xl border border-slate-200 bg-white text-left shadow-xl ${className}`}
    >
      {loading && items.length === 0 ? (
        <p className="px-4 py-3 text-xs text-slate-500">Searching…</p>
      ) : items.length === 0 ? (
        <p className="px-4 py-3 text-xs text-slate-500">
          No products match “{term}”
        </p>
      ) : (
        <ul className="max-h-80 divide-y divide-slate-100 overflow-y-auto">
          {items.map((product) => {
            const image =
              product.images.find((img) => img.isPrimary) ?? product.images[0];
            return (
              <li key={product.id} role="option" aria-selected={false}>
                <Link
                  href={`/products/${product.slug}`}
                  onClick={onSelect}
                  className="flex items-center gap-3 px-3 py-2 transition hover:bg-teal-50"
                >
                  <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-100 bg-slate-50">
                    {image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={image.url}
                        alt={image.altText ?? product.name}
                        className="h-full w-full object-contain"
                      />
                    ) : null}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-semibold text-slate-900">
                      <Highlight text={product.name} term={term} />
                    </span>
                    <span className="block truncate text-[11px] text-slate-500">
                      SKU: {product.sku}
                    </span>
                  </span>
                  <span className="flex-shrink-0 font-mono text-xs font-semibold text-teal-800">
                    {formatINR(product.basePrice)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {items.length > 0 && (
        <Link
          href={allResultsHref}
          onClick={onSelect}
          className="block border-t border-slate-100 bg-slate-50 px-4 py-2 text-center text-xs font-semibold text-teal-700 transition hover:bg-teal-50"
        >
          See all {total} result{total === 1 ? "" : "s"} for “{term}”
        </Link>
      )}
    </div>
  );
}

/** Shows the typed letters in bold inside the product name. */
function Highlight({ text, term }: { text: string; term: string }) {
  const at = text.toLowerCase().indexOf(term.toLowerCase());
  if (at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="bg-transparent font-extrabold text-teal-700">
        {text.slice(at, at + term.length)}
      </mark>
      {text.slice(at + term.length)}
    </>
  );
}
