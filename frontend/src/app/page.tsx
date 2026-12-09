"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Container } from "@/components";
import { AnimatedHeroShowcase } from "@/components/home/AnimatedHeroShowcase";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ProductCard } from "@/components/products/ProductCard";
import {
  bannerService,
  brandService,
  categoryService,
  productService,
  type StoreBanner,
} from "@/services";
import { useStorefront } from "@/store";
import type { Brand, CategoryTreeNode, ProductDetail } from "@/types";

function flattenPopularCategories(nodes: CategoryTreeNode[]): CategoryTreeNode[] {
  const result: CategoryTreeNode[] = [];
  for (const node of nodes) {
    for (const child of node.children) {
      result.push(child);
    }
  }
  return result.slice(0, 6);
}

export default function HomePage() {
  const { recentlyViewed } = useStorefront();

  const [heroBanners, setHeroBanners] = useState<StoreBanner[]>([]);
  const [promoBanners, setPromoBanners] = useState<StoreBanner[]>([]);
  const [categories, setCategories] = useState<CategoryTreeNode[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [bestSellers, setBestSellers] = useState<ProductDetail[]>([]);
  const [newArrivals, setNewArrivals] = useState<ProductDetail[]>([]);
  const [trending, setTrending] = useState<ProductDetail[]>([]);

  useEffect(() => {
    bannerService
      .listPublic("HOME_HERO")
      .then((res) => setHeroBanners(res.data ?? []))
      .catch(() => setHeroBanners([]));

    bannerService
      .listPublic("PROMO")
      .then((res) => setPromoBanners(res.data ?? []))
      .catch(() => setPromoBanners([]));

    categoryService
      .getCustomerTree()
      .then((res) => setCategories(res.data ?? []))
      .catch(() => setCategories([]));

    brandService
      .listPublic(8)
      .then((res) => setBrands(res.data?.items ?? []))
      .catch(() => setBrands([]));

    productService
      .getFeatured(4)
      .then((res) => setBestSellers(res.data ?? []))
      .catch(() => setBestSellers([]));

    productService
      .listPublic({ sort: "newest", limit: 4 })
      .then((res) => setNewArrivals(res.data?.items ?? []))
      .catch(() => setNewArrivals([]));

    productService
      .listPublic({ sort: "featured", limit: 4 })
      .then((res) => setTrending(res.data?.items ?? []))
      .catch(() => setTrending([]));
  }, []);

  const popularCategories = flattenPopularCategories(categories);
  const activeHero = heroBanners[0];

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader />

      <main className="space-y-14 pb-16">
        {/* Hero Banner */}
        <section className="border-b border-slate-100 bg-slate-50">
          <Container className="max-w-7xl py-12 md:py-16">
            {activeHero ? (
              <div className="grid items-center gap-8 md:grid-cols-2">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
                    {activeHero.title}
                  </h1>
                  {activeHero.subtitle && (
                    <p className="mt-3 text-base text-slate-600">
                      {activeHero.subtitle}
                    </p>
                  )}
                  <div className="mt-6 flex gap-3">
                    <Link
                      href={activeHero.linkUrl ?? "/products"}
                      className="rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
                    >
                      Explore Catalog
                    </Link>
                  </div>
                </div>
                <img
                  src={activeHero.imageUrl}
                  alt={activeHero.title}
                  className="h-64 w-full rounded-xl object-cover shadow-sm md:h-80"
                />
              </div>
            ) : (
              <div className="grid items-center gap-8 lg:grid-cols-12">
                <div className="max-w-2xl lg:col-span-5">
                  <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                    Industrial &amp; Consumer Electronics
                  </p>
                  <h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900 md:text-4xl">
                    Precision Electrical Components &amp; Audio Systems
                  </h1>
                  <p className="mt-3 text-sm text-slate-600 md:text-base">
                    Browse certified cables, switchgear, power solutions, and
                    pro-grade audio equipment sourced directly from our live
                    catalog.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href="/categories"
                      className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800"
                    >
                      Browse Categories
                    </Link>
                    <Link
                      href="/products"
                      className="rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50"
                    >
                      View All Products
                    </Link>
                  </div>
                </div>
                <div className="lg:col-span-7">
                  <AnimatedHeroShowcase />
                </div>
              </div>
            )}
          </Container>
        </section>

        {/* Main Categories */}
        <section>
          <Container className="max-w-7xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">
                Main Categories
              </h2>
              <Link
                href="/categories"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                View All →
              </Link>
            </div>
            {categories.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No categories published yet.
              </p>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.fullPath}`}
                    className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-blue-300"
                  >
                    <h3 className="font-semibold text-slate-900">{cat.name}</h3>
                    {cat.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                        {cat.description}
                      </p>
                    )}
                    <p className="mt-3 text-xs font-medium text-blue-600">
                      {cat.children.length} subcategories →
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </Container>
        </section>

        {/* Popular Subcategories */}
        {popularCategories.length > 0 && (
          <section>
            <Container className="max-w-7xl">
              <h2 className="text-xl font-bold text-slate-900">
                Popular Categories
              </h2>
              <div className="mt-5 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {popularCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.fullPath}`}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-center text-sm font-medium text-slate-800 hover:border-blue-300 hover:bg-white"
                  >
                    {cat.name}
                  </Link>
                ))}
              </div>
            </Container>
          </section>
        )}

        {/* Featured Brands */}
        <section>
          <Container className="max-w-7xl">
            <h2 className="text-xl font-bold text-slate-900">
              Featured Brands
            </h2>
            {brands.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No brands published yet.
              </p>
            ) : (
              <div className="mt-5 grid gap-4 grid-cols-2 sm:grid-cols-4 lg:grid-cols-8">
                {brands.map((brand) => (
                  <Link
                    key={brand.id}
                    href={`/products?brandSlug=${encodeURIComponent(brand.slug)}`}
                    className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm hover:border-blue-300"
                  >
                    <span className="text-sm font-semibold text-slate-900">
                      {brand.name}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </Container>
        </section>

        {/* Best Sellers */}
        <section>
          <Container className="max-w-7xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">Best Sellers</h2>
              <Link
                href="/products?sort=featured"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Shop All →
              </Link>
            </div>
            {bestSellers.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No featured products available yet.
              </p>
            ) : (
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {bestSellers.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </Container>
        </section>

        {/* Promotional Banners */}
        {promoBanners.length > 0 && (
          <section>
            <Container className="max-w-7xl">
              <div className="grid gap-4 md:grid-cols-2">
                {promoBanners.map((banner) => (
                  <Link
                    key={banner.id}
                    href={banner.linkUrl ?? "/products"}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-900 p-6 text-white shadow-sm"
                  >
                    <div>
                      <h3 className="text-lg font-bold">{banner.title}</h3>
                      {banner.subtitle && (
                        <p className="mt-1 text-xs text-slate-300">
                          {banner.subtitle}
                        </p>
                      )}
                    </div>
                    <span className="text-xs font-semibold text-blue-400">
                      Explore →
                    </span>
                  </Link>
                ))}
              </div>
            </Container>
          </section>
        )}

        {/* New Arrivals */}
        <section>
          <Container className="max-w-7xl">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900">New Arrivals</h2>
              <Link
                href="/products?sort=newest"
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                View Newest →
              </Link>
            </div>
            {newArrivals.length === 0 ? (
              <p className="mt-4 text-sm text-slate-500">
                No new arrivals yet.
              </p>
            ) : (
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {newArrivals.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </Container>
        </section>

        {/* Trending Products */}
        {trending.length > 0 && (
          <section>
            <Container className="max-w-7xl">
              <h2 className="text-xl font-bold text-slate-900">
                Trending Products
              </h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {trending.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </Container>
          </section>
        )}

        {/* Recently Viewed Products */}
        {recentlyViewed.length > 0 && (
          <section>
            <Container className="max-w-7xl">
              <h2 className="text-xl font-bold text-slate-900">
                Recently Viewed
              </h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {recentlyViewed.slice(0, 4).map((item) => (
                  <ProductCard
                    key={item.id}
                    product={{
                      id: item.id,
                      name: item.name,
                      slug: item.slug,
                      basePrice: item.basePrice,
                      compareAtPrice: item.compareAtPrice,
                      brand: item.brandName ? { name: item.brandName } : null,
                      images: item.imageUrl ? [{ url: item.imageUrl }] : [],
                    }}
                  />
                ))}
              </div>
            </Container>
          </section>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}
