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

const DEFAULT_CATEGORY_CARDS = [
  {
    id: "cables",
    name: "Wires & Cables",
    description: "PVC-insulated copper coils, house wiring, and heavy-duty power cables.",
    image: "/images/hero/cables-coils.png",
    href: "/products?search=cable",
    tag: "Cables",
  },
  {
    id: "mcb",
    name: "MCBs & Circuit Breakers",
    description: "DIN-rail MCBs, isolators, RCCBs, and distribution protection units.",
    image: "/images/hero/mcb-breakers.png",
    href: "/products?search=mcb",
    tag: "Switchgear",
  },
  {
    id: "lighting",
    name: "LED Bulbs & Tube Lights",
    description: "Energy-efficient LED bulbs, linear battens, and commercial fixtures.",
    image: "/images/hero/led-lighting.png",
    href: "/products?search=led",
    tag: "Lighting",
  },
  {
    id: "switches",
    name: "Switches, Sockets & Plugs",
    description: "Modular switches, universal power sockets, and 3-pin plugs.",
    image: "/images/hero/switches-sockets.png",
    href: "/products?search=socket",
    tag: "Modular",
  },
  {
    id: "extension",
    name: "Extension Boards",
    description: "Multi-way surge-protected power strips with individual switch indicators.",
    image: "/images/hero/extension-board.png",
    href: "/products?search=extension",
    tag: "Power Strips",
  },
  {
    id: "tools",
    name: "Electrical Tools & Testers",
    description: "VDE insulated pliers, voltage testers, and electrician screwdrivers.",
    image: "/images/hero/electrical-tools.png",
    href: "/products?search=tools",
    tag: "Tools",
  },
];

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
        <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-br from-slate-50 via-teal-50/40 to-slate-100">
          {/* Subtle futuristic radial glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-24 top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full bg-teal-200/25 blur-3xl"
          />
          <Container className="relative max-w-7xl py-10 md:py-14">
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
                      className="rounded-lg bg-teal-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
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
                <div className="max-w-2xl lg:col-span-6">
                  <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-sm">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4 text-teal-700"
                      aria-hidden="true"
                    >
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                      <path d="m9 12 2 2 4-4" />
                    </svg>
                    <span>Industrial &amp; Consumer Electronics</span>
                  </div>

                  <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                    Precision Electrical{" "}
                    <span className="text-teal-700">Components</span> &amp; Audio
                    Systems
                  </h1>
                  <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 md:text-base">
                    Browse certified cables, switchgear, power solutions, and
                    pro-grade audio equipment sourced directly from our live
                    catalog.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href="/categories"
                      className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-6 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800"
                    >
                      <span>Browse Categories</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                    <Link
                      href="/products"
                      className="rounded-xl border border-slate-300 bg-white px-6 py-3 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50"
                    >
                      View All Products
                    </Link>
                  </div>

                  {/* 4 Trust Badges */}
                  <div className="mt-8 grid grid-cols-2 gap-4 border-t border-slate-200/80 pt-5 sm:grid-cols-4">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-white text-teal-700 shadow-sm ring-1 ring-slate-200">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                          <path d="m9 12 2 2 4-4" />
                        </svg>
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900">100% Certified</p>
                        <p className="text-[11px] text-slate-500">Quality Assured</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-white text-teal-700 shadow-sm ring-1 ring-slate-200">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                          <circle cx="12" cy="8" r="6" />
                          <path d="M15.477 12.89 17 22l-5-3-5 3 1.523-9.11" />
                        </svg>
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Wide Range</p>
                        <p className="text-[11px] text-slate-500">Genuine Catalog</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-white text-teal-700 shadow-sm ring-1 ring-slate-200">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                          <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
                          <path d="M15 18H9" />
                          <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
                          <circle cx="17" cy="18" r="2" />
                          <circle cx="7" cy="18" r="2" />
                        </svg>
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Fast Delivery</p>
                        <p className="text-[11px] text-slate-500">Across India</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-white text-teal-700 shadow-sm ring-1 ring-slate-200">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                          <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                          <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                        </svg>
                      </span>
                      <div>
                        <p className="text-xs font-bold text-slate-900">Expert Support</p>
                        <p className="text-[11px] text-slate-500">Customer Care</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right: Futuristic glowing arch & podium framing AnimatedHeroShowcase untouched */}
                <div className="relative lg:col-span-6">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-teal-400/50 shadow-[0_0_50px_rgba(20,184,166,0.3)] sm:h-80 sm:w-80"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-1 left-1/2 h-10 w-[86%] -translate-x-1/2 rounded-[100%] bg-gradient-to-b from-slate-200 via-slate-300 to-slate-400/80 shadow-[0_6px_28px_rgba(15,118,110,0.28)] ring-2 ring-teal-400/60"
                  />
                  <div className="relative z-10">
                    <AnimatedHeroShowcase />
                  </div>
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
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                View All →
              </Link>
            </div>
            {categories.length === 0 ? (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {DEFAULT_CATEGORY_CARDS.map((card) => (
                  <Link
                    key={card.id}
                    href={card.href}
                    className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-600 hover:shadow-md"
                  >
                    <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-xl bg-teal-50/70 p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={card.image}
                        alt={card.name}
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="inline-block rounded-full bg-teal-50 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-teal-800">
                        {card.tag}
                      </span>
                      <h3 className="mt-1 font-semibold text-slate-900 group-hover:text-teal-700">
                        {card.name}
                      </h3>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">
                        {card.description}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-teal-700">
                        Explore →
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.fullPath}`}
                    className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-600 hover:shadow-md"
                  >
                    <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-xl bg-teal-50/70 p-2 text-lg font-bold text-teal-700">
                      {cat.name.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h3 className="font-semibold text-slate-900 group-hover:text-teal-700">
                        {cat.name}
                      </h3>
                      {cat.description && (
                        <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                          {cat.description}
                        </p>
                      )}
                      <p className="mt-2 text-xs font-semibold text-teal-700">
                        {cat.children.length} subcategories →
                      </p>
                    </div>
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
                    className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-center text-sm font-medium text-slate-800 hover:border-teal-300 hover:bg-white"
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
                    className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm hover:border-teal-300"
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
                className="text-xs font-semibold text-teal-700 hover:underline"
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
                    <span className="text-xs font-semibold text-teal-500">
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
                className="text-xs font-semibold text-teal-700 hover:underline"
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
