"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Container } from "@/components";
import { CategoryBreadcrumbs } from "@/components/categories/CategoryBreadcrumbs";
import { CategoryFilterSidebar } from "@/components/categories/CategoryFilterSidebar";
import { CategorySidebar } from "@/components/categories/CategorySidebar";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ProductCard } from "@/components/products/ProductCard";
import { ApiClientError, categoryService, productService } from "@/services";
import type {
  Category,
  CategoryBreadcrumb,
  CategoryTreeNode,
  ProductDetail,
} from "@/types";

export default function CategoryCatchAllPage() {
  const params = useParams<{ slug: string[] }>();
  const slugSegments = Array.isArray(params?.slug) ? params.slug : [];
  const activeSlug = slugSegments[slugSegments.length - 1] ?? "";
  const currentPath = slugSegments.join("/");

  const [tree, setTree] = useState<CategoryTreeNode[]>([]);
  const [category, setCategory] = useState<Category | null>(null);
  const [breadcrumbs, setBreadcrumbs] = useState<CategoryBreadcrumb[]>([]);
  const [children, setChildren] = useState<Category[]>([]);
  const [products, setProducts] = useState<ProductDetail[]>([]);
  const [selectedFilters, setSelectedFilters] = useState<Record<string, string[]>>({});
  const [sort, setSort] = useState<"featured" | "newest" | "price_asc" | "price_desc">("featured");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!activeSlug) return;
    setLoading(true);
    setError(null);

    const activeFilterEntry = Object.entries(selectedFilters).find(
      ([, vals]) => vals.length > 0
    );

    Promise.all([
      categoryService.getCustomerTree(),
      categoryService.getBySlug(activeSlug),
      productService.listPublic({
        categorySlug: activeSlug,
        page,
        limit: 12,
        sort,
        attributeCode: activeFilterEntry?.[0],
        attributeValue: activeFilterEntry?.[1]?.[0],
      }),
    ])
      .then(([treeRes, catRes, prodRes]) => {
        setTree(treeRes.data ?? []);
        setCategory(catRes.data?.category ?? null);
        setBreadcrumbs(catRes.data?.breadcrumbs ?? []);
        setChildren(catRes.data?.children ?? []);
        setProducts(prodRes.data?.items ?? []);
        setTotalPages(prodRes.data?.pagination?.totalPages ?? 1);
      })
      .catch((err) => {
        setError(
          err instanceof ApiClientError ? err.message : "Category not found"
        );
      })
      .finally(() => setLoading(false));
  }, [activeSlug, page, sort, selectedFilters]);

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <Container className="max-w-7xl py-8">
        {loading ? (
          <p className="text-sm text-slate-500">Loading category...</p>
        ) : error || !category ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
            <h1 className="text-lg font-semibold text-slate-900">
              Category Not Found
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              {error ?? "The requested category does not exist."}
            </p>
            <Link
              href="/categories"
              className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white"
            >
              Browse All Categories
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            <CategoryBreadcrumbs breadcrumbs={breadcrumbs} />

            <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
              <div className="space-y-4">
                <CategorySidebar tree={tree} activeSlug={activeSlug} />
                <CategoryFilterSidebar
                  slug={activeSlug}
                  selectedFilters={selectedFilters}
                  onFilterChange={(code, value, checked) => {
                    setPage(1);
                    setSelectedFilters((prev) => {
                      const curr = prev[code] ?? [];
                      return {
                        ...prev,
                        [code]: checked
                          ? [...curr, value]
                          : curr.filter((v) => v !== value),
                      };
                    });
                  }}
                />
              </div>

              <div className="space-y-6">
                <section className="rounded-xl border border-slate-200 bg-slate-50 p-6">
                  <h1 className="text-2xl font-bold text-slate-900">
                    {category.name}
                  </h1>
                  {category.description && (
                    <p className="mt-2 text-sm text-slate-600">
                      {category.description}
                    </p>
                  )}
                </section>

                {children.length > 0 && (
                  <section className="space-y-3">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Subcategories
                    </h2>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {children.map((child) => (
                        <Link
                          key={child.id}
                          href={`/categories/${currentPath}/${child.slug}`}
                          className="rounded-lg border border-slate-200 bg-white p-4 text-sm font-medium text-slate-800 shadow-sm hover:border-blue-300"
                        >
                          {child.name} →
                        </Link>
                      ))}
                    </div>
                  </section>
                )}

                <section className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                      Products ({products.length})
                    </h2>
                    <select
                      value={sort}
                      onChange={(e) => {
                        setPage(1);
                        setSort(
                          e.target.value as
                            | "featured"
                            | "newest"
                            | "price_asc"
                            | "price_desc"
                        );
                      }}
                      className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
                    >
                      <option value="featured">Sort: Featured</option>
                      <option value="newest">Sort: Newest</option>
                      <option value="price_asc">Price: Low to High</option>
                      <option value="price_desc">Price: High to Low</option>
                    </select>
                  </div>

                  {products.length === 0 ? (
                    <p className="rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm text-slate-500">
                      No products match the selected criteria.
                    </p>
                  ) : (
                    <>
                      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                        {products.map((product) => (
                          <ProductCard key={product.id} product={product} />
                        ))}
                      </div>

                      <div className="flex items-center justify-center gap-3 pt-4 text-xs">
                        <button
                          type="button"
                          disabled={page <= 1}
                          onClick={() => setPage((p) => p - 1)}
                          className="rounded border border-slate-300 px-3 py-1.5 disabled:opacity-40"
                        >
                          Previous
                        </button>
                        <span className="text-slate-600">
                          Page {page} of {totalPages}
                        </span>
                        <button
                          type="button"
                          disabled={page >= totalPages}
                          onClick={() => setPage((p) => p + 1)}
                          className="rounded border border-slate-300 px-3 py-1.5 disabled:opacity-40"
                        >
                          Next
                        </button>
                      </div>
                    </>
                  )}
                </section>
              </div>
            </div>
          </div>
        )}
      </Container>
      <SiteFooter />
    </div>
  );
}
