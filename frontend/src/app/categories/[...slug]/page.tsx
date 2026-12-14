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
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHero } from "@/components/ui/PageHero";
import { CardGridSkeleton } from "@/components/ui/Skeletons";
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
  const [selectedFilters, setSelectedFilters] = useState<
    Record<string, string[]>
  >({});
  const [sort, setSort] = useState<
    "featured" | "newest" | "price_asc" | "price_desc"
  >("featured");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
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
        setTotal(prodRes.data?.pagination?.total ?? 0);
      })
      .catch((err) => {
        setError(
          err instanceof ApiClientError ? err.message : "Category not found"
        );
      })
      .finally(() => setLoading(false));
  }, [activeSlug, page, sort, selectedFilters]);

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main>
        {category && (
          <PageHero
            title={category.name}
            description={category.description}
            breadcrumb={<CategoryBreadcrumbs breadcrumbs={breadcrumbs} />}
          />
        )}
        <Container className="max-w-7xl py-8">
          {loading && !category ? (
            <CardGridSkeleton />
          ) : error || !category ? (
            <EmptyState
              title="Category not found"
              description={error ?? "The requested category does not exist."}
              actionLabel="Browse All Categories"
              actionHref="/categories"
            />
          ) : (
            <div className="space-y-6">
              <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
                <div className="space-y-4 lg:sticky lg:top-32 lg:max-h-[calc(100vh-9rem)] lg:self-start lg:overflow-y-auto">
                  <div className="hidden lg:block">
                    <CategorySidebar tree={tree} activeSlug={activeSlug} />
                  </div>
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
                  {children.length > 0 && (
                    <section className="space-y-3">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        Subcategories
                      </h2>
                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                        {children.map((child) => (
                          <Link
                            key={child.id}
                            href={`/categories/${currentPath}/${child.slug}`}
                            className="card flex items-center justify-between p-4 text-sm font-semibold text-slate-800 transition hover:border-teal-500 hover:text-teal-800"
                          >
                            {child.name}
                            <span aria-hidden="true" className="text-teal-700">
                              →
                            </span>
                          </Link>
                        ))}
                      </div>
                    </section>
                  )}

                  <section className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
                        Products ({total})
                      </h2>
                      <select
                        aria-label="Sort products"
                        value={sort}
                        onChange={(e) => {
                          setPage(1);
                          setSort(
                            e.target.value as
                              "featured" | "newest" | "price_asc" | "price_desc"
                          );
                        }}
                        className="field w-auto"
                      >
                        <option value="featured">Sort: Featured</option>
                        <option value="newest">Sort: Newest</option>
                        <option value="price_asc">Price: Low to High</option>
                        <option value="price_desc">Price: High to Low</option>
                      </select>
                    </div>

                    {loading ? (
                      <CardGridSkeleton />
                    ) : products.length === 0 ? (
                      <EmptyState
                        title="No products here yet"
                        description="Try removing a filter, or browse the full catalog."
                        actionLabel="Browse Products"
                        actionHref="/products"
                      />
                    ) : (
                      <>
                        <div className="grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-3 2xl:grid-cols-4">
                          {products.map((product) => (
                            <ProductCard key={product.id} product={product} />
                          ))}
                        </div>

                        <div className="flex items-center justify-center gap-3 pt-4 text-sm">
                          <button
                            type="button"
                            disabled={page <= 1}
                            onClick={() => setPage((p) => p - 1)}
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
                            onClick={() => setPage((p) => p + 1)}
                            className="btn-secondary"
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
      </main>
      <SiteFooter />
    </div>
  );
}
