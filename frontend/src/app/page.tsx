"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Container } from "@/components";
import { useStoreSettings } from "@/components/StoreContact";
import { HeroSection } from "@/components/home/HeroSection";
import { HomeReviewsSection } from "@/components/home/HomeReviewsSection";
import {
  CategoryCard,
  getCategoryImage,
} from "@/components/categories/CategoryCard";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ProductCard } from "@/components/products/ProductCard";
import { CardGridSkeleton } from "@/components/ui/Skeletons";
import {
  bannerService,
  brandService,
  categoryService,
  productService,
  type StoreBanner,
} from "@/services";
import { useStorefront } from "@/store";
import type { Brand, CategoryTreeNode, ProductDetail } from "@/types";

/** Placeholder cards shown while the categories load. */
const CATEGORY_SKELETON_COUNT = 6;

function flattenPopularCategories(
  nodes: CategoryTreeNode[]
): CategoryTreeNode[] {
  const result: CategoryTreeNode[] = [];
  for (const node of nodes) {
    if (node.children.length > 0) {
      result.push(node.children[0]);
    }
  }
  return result.slice(0, 6);
}

export default function HomePage() {
  const { recentlyViewed } = useStorefront();
  const { featuredHeading, showPromo } = useStoreSettings();

  const [heroBanners, setHeroBanners] = useState<StoreBanner[]>([]);
  const [promoBanners, setPromoBanners] = useState<StoreBanner[]>([]);
  const [categories, setCategories] = useState<CategoryTreeNode[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [bestSellers, setBestSellers] = useState<ProductDetail[]>([]);
  const [newArrivals, setNewArrivals] = useState<ProductDetail[]>([]);
  const [trending, setTrending] = useState<ProductDetail[]>([]);
  const [trendingPicked, setTrendingPicked] = useState(false);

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
      .catch(() => setCategories([]))
      .finally(() => setCategoriesLoading(false));

    brandService
      .listPublic(8)
      .then((res) => setBrands(res.data?.items ?? []))
      .catch(() => setBrands([]));

    productService
      .getFeatured(4)
      .then((res) => setBestSellers(res.data ?? []))
      .catch(() => setBestSellers([]))
      .finally(() => setFeaturedLoading(false));

    // New Arrivals: products ticked in Admin > Products, else the newest ones
    productService
      .listPublic({ isNewArrival: true, sort: "newest", limit: 4 })
      .then(async (res) => {
        const picked = res.data?.items ?? [];
        if (picked.length > 0) return picked;
        const auto = await productService.listPublic({ sort: "newest", limit: 4 });
        return auto.data?.items ?? [];
      })
      .then(setNewArrivals)
      .catch(() => setNewArrivals([]));

    // Trending: products ticked in Admin > Products, else the most popular ones
    productService
      .listPublic({ isTrending: true, sort: "newest", limit: 4 })
      .then(async (res) => {
        const picked = res.data?.items ?? [];
        if (picked.length > 0) {
          setTrendingPicked(true);
          return picked;
        }
        const auto = await productService.listPublic({ sort: "popularity", limit: 8 });
        return auto.data?.items ?? [];
      })
      .then(setTrending)
      .catch(() => setTrending([]));
  }, []);

  const popularCategories = flattenPopularCategories(categories);
  // Admin picks are shown as chosen; the automatic list skips products
  // already shown under "Featured Products"
  const trendingProducts = (
    trendingPicked
      ? trending
      : trending.filter((p) => !bestSellers.some((b) => b.id === p.id))
  ).slice(0, 4);

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <SiteHeader />

      <main className="space-y-4 pb-0">
        <HeroSection banners={heroBanners} categories={categories} />

        {/* Main Categories */}
        <section>
          <Container className="max-w-7xl">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Electrical &amp; Audio Departments
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Shop by Category
                </h2>
              </div>
              <Link
                href="/categories"
                className="inline-flex items-center gap-1 text-sm font-semibold text-teal-700 transition hover:text-teal-900"
              >
                View All Categories
                <span aria-hidden="true">›</span>
              </Link>
            </div>
            {categoriesLoading ? (
              <CardGridSkeleton
                count={CATEGORY_SKELETON_COUNT}
                className="-mx-3 mt-3 grid scroll-px-3 snap-x snap-mandatory auto-cols-[calc((100%-0.75rem)/2)] grid-flow-col gap-3 overflow-x-auto px-3 pb-5 pt-3 no-scrollbar sm:auto-cols-[calc((100%-2rem)/3)] sm:gap-4 lg:auto-cols-[calc((100%-5rem)/6)]"
              />
            ) : categories.length === 0 ? (
              <div className="card mt-6 p-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Browse everything currently available in the store.
                </p>
                <Link href="/products" className="btn-primary mt-4">
                  View All Products
                </Link>
              </div>
            ) : (
              <div className="-mx-3 mt-2 grid scroll-px-3 snap-x snap-mandatory auto-cols-[calc((100%-0.75rem)/2)] grid-flow-col gap-3 overflow-x-auto px-3 pb-2 pt-2 no-scrollbar sm:auto-cols-[calc((100%-2rem)/3)] sm:gap-4 lg:auto-cols-[calc((100%-5rem)/6)]">
                {categories.map((cat, idx) => (
                  <CategoryCard
                    key={cat.id}
                    href={`/categories/${cat.fullPath}`}
                    name={cat.name}
                    image={getCategoryImage(cat)}
                    productCount={cat.productCount}
                    highlighted={idx === 0}
                    className="snap-start"
                  />
                ))}
              </div>
            )}
          </Container>
        </section>

        {/* Promotional Banners (Admin Marketing) — right after Categories */}
        {showPromo !== false && promoBanners.length > 0 && (
          <section>
            <Container className="max-w-7xl">
              <div
                className={`grid gap-4 ${
                  promoBanners.length === 1 ? "grid-cols-1" : "md:grid-cols-2"
                }`}
              >
                {promoBanners.map((banner) => (
                  <Link
                    key={banner.id}
                    href={banner.linkUrl ?? "/products"}
                    data-reveal
                    className="card-glow group relative flex h-[160px] items-center justify-between gap-4 overflow-hidden rounded-2xl bg-brand-ink p-6 text-white shadow-md hover:-translate-y-1 sm:h-[180px]"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={banner.imageUrl}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-gradient-to-r from-brand-ink/95 via-brand-ink/70 to-brand-ink/30"
                    />
                    <div className="relative">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-teal-300">
                        Special Offer
                      </span>
                      <h3 className="mt-1 text-lg font-bold">{banner.title}</h3>
                      {banner.subtitle && (
                        <p className="mt-1 text-xs text-slate-200">
                          {banner.subtitle}
                        </p>
                      )}
                    </div>
                    <span className="relative flex-shrink-0 rounded-full bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white transition group-hover:bg-teal-600">
                      Explore{" "}
                      <span
                        aria-hidden="true"
                        className="inline-block transition-transform group-hover:translate-x-1"
                      >
                        →
                      </span>
                    </span>
                  </Link>
                ))}
              </div>
            </Container>
          </section>
        )}

        {/* Popular Subcategories */}
        {popularCategories.length > 0 && (
          <section className="border-y border-slate-100 bg-slate-50/70 py-5">
            <Container className="max-w-7xl">
              <div className="flex items-end justify-between">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    Quick Access
                  </p>
                  <h2 className="mt-1 text-xl font-bold text-slate-900">
                    Popular Subcategories
                  </h2>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {popularCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.fullPath}`}
                    data-reveal
                    className="card-glow group flex flex-col items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-center shadow-sm hover:-translate-y-1 hover:border-teal-600"
                  >
                    <span className="card-shine relative flex h-16 w-16 items-center justify-center overflow-hidden rounded-xl bg-teal-50/70 p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getCategoryImage(cat)}
                        alt=""
                        className="h-full w-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-110"
                      />
                    </span>
                    <span className="line-clamp-2 text-xs font-semibold text-slate-800 group-hover:text-teal-700">
                      {cat.name}
                    </span>
                  </Link>
                ))}
              </div>
            </Container>
          </section>
        )}

        {/* Featured Products / Best Sellers */}
        <section>
          <Container className="max-w-7xl">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Top Picks
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                  {featuredHeading}
                </h2>
              </div>
              <Link
                href="/products?sort=featured"
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-teal-600 hover:text-teal-700"
              >
                Shop All →
              </Link>
            </div>
            {featuredLoading ? (
              <CardGridSkeleton
                count={4}
                className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 2xl:grid-cols-5"
              />
            ) : bestSellers.length === 0 ? (
              <div className="mt-6 card p-10 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Our featured picks are being refreshed. Explore the full range
                  in the meantime.
                </p>
                <Link href="/products" className="btn-primary mt-4">
                  Browse Full Catalog
                </Link>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-5">
                {bestSellers.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </Container>
        </section>

        {/* New Arrivals */}
        {newArrivals.length > 0 && (
          <section className="border-t border-slate-100 bg-slate-50/50 py-5">
            <Container className="max-w-7xl">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    Just Added
                  </p>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                    New Arrivals
                  </h2>
                </div>
                <Link
                  href="/products?sort=newest"
                  className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-teal-600 hover:text-teal-700"
                >
                  View Newest →
                </Link>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-5">
                {newArrivals.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            </Container>
          </section>
        )}

        {/* Featured Brands (Admin Brands) */}
        {brands.length > 0 && (
          <section>
            <Container className="max-w-7xl">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    Authorized Partners
                  </p>
                  <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                    Featured Brands
                  </h2>
                </div>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-6">
                {brands.map((brand) => (
                  <Link
                    key={brand.id}
                    href={`/products?brandSlug=${encodeURIComponent(brand.slug)}`}
                    data-reveal
                    className="card-glow group flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm hover:-translate-y-1 hover:border-teal-600"
                  >
                    {brand.logoUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={brand.logoUrl}
                        alt=""
                        className="h-11 max-w-full object-contain transition-transform duration-300 group-hover:scale-110"
                      />
                    ) : (
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-50 text-sm font-bold text-teal-800 ring-1 ring-teal-200 transition duration-300 group-hover:scale-110 group-hover:bg-teal-700 group-hover:text-white">
                        {brand.name.slice(0, 2).toUpperCase()}
                      </span>
                    )}
                    <span className="mt-2.5 text-sm font-semibold text-slate-900 group-hover:text-teal-700">
                      {brand.name}
                    </span>
                    <span className="mt-0.5 text-[11px] text-slate-500">
                      Shop Brand →
                    </span>
                  </Link>
                ))}
              </div>
            </Container>
          </section>
        )}

        {/* Trending Products */}
        {trendingProducts.length > 0 && (
          <section>
            <Container className="max-w-7xl">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Customer Favorites
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                  Trending Products
                </h2>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 2xl:grid-cols-5">
                {trendingProducts.map((p) => (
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
              <div className="mt-5 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4 2xl:grid-cols-5">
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

        <HomeReviewsSection />

        {/* Storefront Value Propositions */}
        <section className="border-t border-slate-200 bg-slate-50 py-6">
          <Container className="max-w-7xl">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div
                data-reveal
                className="card-glow rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:-translate-y-1 hover:border-teal-400/60"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  GST Billing
                </p>
                <h3 className="mt-1 font-semibold text-slate-900">
                  100% Tax Invoice Ready
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Instant GST-compliant invoice generation for personal and B2B
                  electrical orders.
                </p>
              </div>
              <div
                data-reveal
                className="card-glow rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:-translate-y-1 hover:border-teal-400/60"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  Pan-India Shipping
                </p>
                <h3 className="mt-1 font-semibold text-slate-900">
                  Live PIN Serviceability
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Tracked courier dispatch via Shiprocket with real-time AWB
                  status updates.
                </p>
              </div>
              <div
                data-reveal
                className="card-glow rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:-translate-y-1 hover:border-teal-400/60"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  Secure Checkout
                </p>
                <h3 className="mt-1 font-semibold text-slate-900">
                  UPI, Cards &amp; Netbanking
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Protected Razorpay payment verification with server-side stock
                  reservation.
                </p>
              </div>
              <div
                data-reveal
                className="card-glow rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:-translate-y-1 hover:border-teal-400/60"
              >
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  Warranty &amp; Returns
                </p>
                <h3 className="mt-1 font-semibold text-slate-900">
                  Hassle-Free Support
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Manufacturer warranty coverage and transparent return tracking
                  from your account.
                </p>
              </div>
            </div>
          </Container>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
