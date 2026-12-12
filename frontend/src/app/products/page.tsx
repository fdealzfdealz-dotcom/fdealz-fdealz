"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { Container } from "@/components";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ProductCard } from "@/components/products/ProductCard";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHero } from "@/components/ui/PageHero";
import { CardGridSkeleton } from "@/components/ui/Skeletons";
import { brandService, categoryService, productService } from "@/services";
import type { Brand, CategoryTreeNode, ProductDetail } from "@/types";

type SortKey =
  | "featured"
  | "newest"
  | "price_asc"
  | "price_desc"
  | "popularity"
  | "best_selling"
  | "rating";

function flattenCategories(
  nodes: CategoryTreeNode[],
  depth = 0
): Array<{ slug: string; label: string }> {
  const out: Array<{ slug: string; label: string }> = [];
  for (const n of nodes) {
    out.push({ slug: n.slug, label: `${"— ".repeat(depth)}${n.name}` });
    if (n.children.length > 0) {
      out.push(...flattenCategories(n.children, depth + 1));
    }
  }
  return out;
}

function ProductsCatalogContent() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const search = searchParams.get("search") ?? "";
  const categorySlug = searchParams.get("categorySlug") ?? "";
  const brandSlug = searchParams.get("brandSlug") ?? "";
  const minPrice = searchParams.get("minPrice") ?? "";
  const maxPrice = searchParams.get("maxPrice") ?? "";
  const inStock = searchParams.get("inStock") === "true";
  const minDiscount = searchParams.get("minDiscount") ?? "";
  const minWarrantyMonths = searchParams.get("minWarrantyMonths") ?? "";
  const sort = (searchParams.get("sort") as SortKey) || "featured";
  const page = Math.max(1, Number(searchParams.get("page") ?? 1));

  const [categories, setCategories] = useState<
    Array<{ slug: string; label: string }>
  >([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [products, setProducts] = useState<ProductDetail[]>([]);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);

  useEffect(() => {
    categoryService
      .getCustomerTree()
      .then((res) => setCategories(flattenCategories(res.data ?? [])))
      .catch(() => setCategories([]));

    brandService
      .listPublic(50)
      .then((res) => setBrands(res.data?.items ?? []))
      .catch(() => setBrands([]));
  }, []);

  useEffect(() => {
    let stale = false;
    setLoading(true);
    setFailed(false);
    productService
      .listPublic({
        page,
        limit: 12,
        search: search || undefined,
        categorySlug: categorySlug || undefined,
        brandSlug: brandSlug || undefined,
        minPrice: minPrice ? Number(minPrice) : undefined,
        maxPrice: maxPrice ? Number(maxPrice) : undefined,
        inStock: inStock ? true : undefined,
        minDiscount: minDiscount ? Number(minDiscount) : undefined,
        minWarrantyMonths: minWarrantyMonths
          ? Number(minWarrantyMonths)
          : undefined,
        sort,
      })
      .then((res) => {
        if (stale) return;
        setProducts(res.data?.items ?? []);
        setTotalPages(res.data?.pagination?.totalPages ?? 1);
        setTotal(res.data?.pagination?.total ?? 0);
      })
      .catch(() => {
        if (stale) return;
        setProducts([]);
        setTotal(0);
        setFailed(true);
      })
      .finally(() => {
        if (!stale) setLoading(false);
      });
    // Ignore responses for filters the shopper has since changed
    return () => {
      stale = true;
    };
  }, [
    page,
    search,
    categorySlug,
    brandSlug,
    minPrice,
    maxPrice,
    inStock,
    minDiscount,
    minWarrantyMonths,
    sort,
  ]);

  function updateQueryParam(updates: Record<string, string | undefined>) {
    const next = new URLSearchParams(searchParams.toString());
    for (const [k, v] of Object.entries(updates)) {
      if (!v) {
        next.delete(k);
      } else {
        next.set(k, v);
      }
    }
    if (!("page" in updates)) {
      next.set("page", "1");
    }
    router.replace(`/products?${next.toString()}`, {
      scroll: "page" in updates,
    });
  }

  return (
    <main>
      <PageHero
        eyebrow={sort === "newest" ? "Just added" : "Shop FDealz"}
        title={
          search
            ? `Results for “${search}”`
            : sort === "newest"
              ? "New Arrivals"
              : "All Products"
        }
        description="Genuine electrical and audio components with GST invoice and pan-India delivery."
        crumbs={[{ label: "Products" }]}
      />
      <Container className="max-w-7xl py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-slate-600" aria-live="polite">
            {loading
              ? "Loading products..."
              : `${total} ${total === 1 ? "product" : "products"}`}
          </p>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setFiltersOpen((prev) => !prev)}
              aria-expanded={filtersOpen}
              aria-controls="product-filters"
              className="btn-secondary lg:hidden"
            >
              {filtersOpen ? "Hide Filters" : "Filters"}
            </button>
            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => updateQueryParam({ sort: e.target.value })}
              className="field w-auto"
            >
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
              <option value="popularity">Popularity</option>
              <option value="best_selling">Best Selling</option>
              <option value="rating">Customer Rating</option>
            </select>
          </div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
          {/* URL-Synced Filters Sidebar */}
          <aside
            id="product-filters"
            className={`card h-fit space-y-4 p-5 text-sm lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto ${
              filtersOpen ? "" : "hidden"
            }`}
          >
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                Filters
              </h2>
              <button
                type="button"
                onClick={() => router.replace("/products")}
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                Reset
              </button>
            </div>

            <div>
              <label className="field-label">Category</label>
              <select
                value={categorySlug}
                onChange={(e) =>
                  updateQueryParam({
                    categorySlug: e.target.value || undefined,
                  })
                }
                className="field"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label">Brand</label>
              <select
                value={brandSlug}
                onChange={(e) =>
                  updateQueryParam({ brandSlug: e.target.value || undefined })
                }
                className="field"
              >
                <option value="">All Brands</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.slug}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="field-label">Price Range (₹)</label>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={0}
                  placeholder="Min"
                  value={minPrice}
                  onChange={(e) =>
                    updateQueryParam({ minPrice: e.target.value || undefined })
                  }
                  className="field"
                />
                <input
                  type="number"
                  min={0}
                  placeholder="Max"
                  value={maxPrice}
                  onChange={(e) =>
                    updateQueryParam({ maxPrice: e.target.value || undefined })
                  }
                  className="field"
                />
              </div>
            </div>

            <div>
              <label className="field-label">Min Discount (%)</label>
              <input
                type="number"
                min={0}
                max={90}
                placeholder="e.g. 10"
                value={minDiscount}
                onChange={(e) =>
                  updateQueryParam({ minDiscount: e.target.value || undefined })
                }
                className="field"
              />
            </div>

            <div>
              <label className="field-label">Min Warranty (Months)</label>
              <input
                type="number"
                min={0}
                placeholder="e.g. 12"
                value={minWarrantyMonths}
                onChange={(e) =>
                  updateQueryParam({
                    minWarrantyMonths: e.target.value || undefined,
                  })
                }
                className="field"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                className="h-4 w-4 accent-teal-700"
                checked={inStock}
                onChange={(e) =>
                  updateQueryParam({
                    inStock: e.target.checked ? "true" : undefined,
                  })
                }
              />
              In Stock Only
            </label>
          </aside>

          <div>
            {loading ? (
              <CardGridSkeleton />
            ) : products.length === 0 ? (
              <EmptyState
                title={
                  failed
                    ? "Products couldn't be loaded"
                    : "No matching products"
                }
                description={
                  failed
                    ? "Please refresh the page in a moment."
                    : "Try a different search term or clear some filters."
                }
                actionLabel={failed ? "Browse Categories" : "Clear Filters"}
                actionHref={failed ? "/categories" : "/products"}
              />
            ) : (
              <>
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {products.map((product) => (
                    <ProductCard key={product.id} product={product} />
                  ))}
                </div>

                <div className="mt-8 flex items-center justify-center gap-3 text-sm">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => updateQueryParam({ page: String(page - 1) })}
                    className="btn-secondary"
                  >
                    Previous
                  </button>
                  <span className="text-slate-600">
                    Page {page} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => updateQueryParam({ page: String(page + 1) })}
                    className="btn-secondary"
                  >
                    Next
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </Container>
    </main>
  );
}

export default function ProductsCatalogPage() {
  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <Suspense
        fallback={<div className="p-8 text-sm text-slate-500">Loading...</div>}
      >
        <ProductsCatalogContent />
      </Suspense>
      <SiteFooter />
    </div>
  );
}
