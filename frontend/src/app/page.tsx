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

function getCategoryImage(cat: {
  slug: string;
  name: string;
  imageUrl?: string | null;
}): string {
  if (cat.imageUrl) {
    return cat.imageUrl;
  }
  const key = `${cat.slug} ${cat.name}`.toLowerCase();
  if (key.includes("connector") || key.includes("audio") || key.includes("speaker")) {
    return "/images/products/banana-plug/1.jpg";
  }
  if (key.includes("cable") || key.includes("wire")) {
    return "/images/hero/cables-coils.png";
  }
  if (key.includes("light") || key.includes("led") || key.includes("bulb")) {
    return "/images/hero/led-lighting.png";
  }
  if (key.includes("socket") || key.includes("switch")) {
    return "/images/hero/switches-sockets.png";
  }
  if (key.includes("extension") || key.includes("power")) {
    return "/images/hero/extension-board.png";
  }
  if (key.includes("tool") || key.includes("tester")) {
    return "/images/hero/electrical-tools.png";
  }
  return "/images/hero/mcb-breakers.png";
}

function flattenPopularCategories(nodes: CategoryTreeNode[]): CategoryTreeNode[] {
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
          {/* Subtle corner teal wave accent */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-16 -right-16 h-56 w-72 -rotate-12 rounded-[48px] bg-gradient-to-tr from-teal-700/85 via-teal-500/70 to-teal-300/40 blur-[1px]"
          />
          <Container className="relative max-w-7xl py-6 md:py-8">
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
                  className="h-52 w-full rounded-xl object-cover shadow-sm md:h-64"
                />
              </div>
            ) : (
              <div className="grid items-center gap-6 lg:grid-cols-12">
                <div className="max-w-2xl lg:col-span-6">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Industrial &amp; Consumer Electronics
                    </span>
                    <span className="h-0.5 w-8 rounded-full bg-teal-600" />
                  </div>

                  <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl lg:text-[38px] lg:leading-[1.1]">
                    Precision Electrical
                    <br />
                    Components &amp;
                    <br />
                    <span className="text-teal-700">Audio Systems</span>
                  </h1>
                  <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-slate-600">
                    Browse certified cables, switchgear, power solutions, and
                    pro-grade audio equipment sourced directly from our live
                    catalog.
                  </p>

                  {/* 3 Inline Trust Badges */}
                  <div className="mt-4 flex flex-wrap items-center gap-5">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-200">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                          <path d="m9 12 2 2 4-4" />
                        </svg>
                      </span>
                      <div className="text-xs font-semibold leading-tight text-slate-800">
                        Certified
                        <br />
                        Products
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-200">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                          <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
                          <path d="M15 18H9" />
                          <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
                          <circle cx="17" cy="18" r="2" />
                          <circle cx="7" cy="18" r="2" />
                        </svg>
                      </span>
                      <div className="text-xs font-semibold leading-tight text-slate-800">
                        Fast &amp; Reliable
                        <br />
                        Delivery
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 ring-1 ring-teal-200">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                          <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                          <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                        </svg>
                      </span>
                      <div className="text-xs font-semibold leading-tight text-slate-800">
                        Expert
                        <br />
                        Support
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-3">
                    <Link
                      href="/categories"
                      className="inline-flex items-center gap-2 rounded-xl bg-teal-800 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-900"
                    >
                      <span>Browse Categories</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                    <Link
                      href="/products"
                      className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:bg-slate-50"
                    >
                      View All Products
                    </Link>
                  </div>
                </div>

                {/* Right: Unique 3D Electrical Power-Rail Pedestal with AnimatedHeroShowcase */}
                <div className="relative pb-5 lg:col-span-6">
                  {/* Soft ambient teal & contact shadow beneath the products */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-6 left-1/2 h-20 w-56 -translate-x-1/2 rounded-full bg-teal-400/30 blur-2xl"
                  />

                  {/* Unique 3D-perspective Electrical Power-Rail & Copper Busbar Pedestal */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-0 left-1/2 z-0 w-[92%] -translate-x-1/2"
                  >
                    <svg
                      viewBox="0 0 600 76"
                      className="h-auto w-full drop-shadow-[0_14px_22px_rgba(15,23,42,0.22)]"
                      fill="none"
                    >
                      <defs>
                        <linearGradient id="pedestal-top" x1="0" y1="0" x2="600" y2="0" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#cbd5e1" />
                          <stop offset="25%" stopColor="#f1f5f9" />
                          <stop offset="50%" stopColor="#ffffff" />
                          <stop offset="75%" stopColor="#e2e8f0" />
                          <stop offset="100%" stopColor="#94a3b8" />
                        </linearGradient>
                        <linearGradient id="pedestal-front" x1="0" y1="42" x2="600" y2="42" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#0f172a" />
                          <stop offset="50%" stopColor="#1e293b" />
                          <stop offset="100%" stopColor="#0f172a" />
                        </linearGradient>
                        <linearGradient id="copper-bar" x1="120" y1="0" x2="480" y2="0" gradientUnits="userSpaceOnUse">
                          <stop offset="0%" stopColor="#b45309" />
                          <stop offset="50%" stopColor="#f59e0b" />
                          <stop offset="100%" stopColor="#b45309" />
                        </linearGradient>
                      </defs>

                      {/* Angled brushed-metal top deck */}
                      <path
                        d="M54 8 L546 8 L586 42 L14 42 Z"
                        fill="url(#pedestal-top)"
                        stroke="#94a3b8"
                        strokeOpacity="0.6"
                        strokeWidth="1"
                      />

                      {/* Subtle recessed circuit & copper busbar lines on deck */}
                      <path d="M92 26 H235 L252 18 H348 L365 26 H508" stroke="#0f766e" strokeOpacity="0.35" strokeWidth="1.5" />
                      <path
                        d="M92 26 H235 L252 18 H348 L365 26 H508"
                        stroke="#14b8a6"
                        strokeWidth="2.2"
                        strokeLinecap="round"
                        strokeDasharray="48 260"
                        className="animate-wire-pulse"
                      />

                      {/* Copper terminal pins along deck */}
                      <rect x="86" y="23" width="10" height="5" rx="1.5" fill="url(#copper-bar)" />
                      <rect x="504" y="23" width="10" height="5" rx="1.5" fill="url(#copper-bar)" />
                      <circle cx="252" cy="18" r="2.5" fill="#0f766e" />
                      <circle cx="348" cy="18" r="2.5" fill="#0f766e" />

                      {/* Dark anodized front bezel with live teal power strip */}
                      <path
                        d="M14 42 L586 42 L578 58 C577 61 574 63 570 63 L30 63 C26 63 23 61 22 58 Z"
                        fill="url(#pedestal-front)"
                      />
                      {/* Glowing teal power-rail accent along front edge */}
                      <rect x="56" y="49" width="488" height="2.5" rx="1.25" fill="#0f766e" fillOpacity="0.55" />
                      <rect x="210" y="48.5" width="180" height="3.5" rx="1.75" fill="#14b8a6" />

                      {/* Copper power-status terminal accents */}
                      <circle cx="42" cy="51" r="2.5" fill="#14b8a6" />
                      <circle cx="558" cy="51" r="2.5" fill="#f59e0b" />
                    </svg>
                  </div>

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
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Browse By Category
                </p>
                <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                  Shop Electrical &amp; Audio Categories
                </h2>
              </div>
              <Link
                href="/categories"
                className="rounded-full border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
              >
                View All Categories →
              </Link>
            </div>
            {categories.length === 0 ? (
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
              <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {categories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.fullPath}`}
                    className="group flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-600 hover:shadow-md"
                  >
                    <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-xl bg-teal-50/70 p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getCategoryImage(cat)}
                        alt={cat.name}
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110"
                      />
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
                        {cat.children.length > 0
                          ? `${cat.children[0].name} →`
                          : "Explore →"}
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
          <section className="border-y border-slate-100 bg-slate-50/70 py-10">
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
              <div className="mt-5 grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {popularCategories.map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/categories/${cat.fullPath}`}
                    className="group flex flex-col items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-3.5 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-teal-600 hover:shadow-md"
                  >
                    <div className="flex h-16 w-16 items-center justify-center rounded-xl bg-teal-50/70 p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={getCategoryImage(cat)}
                        alt={cat.name}
                        className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110"
                      />
                    </div>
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
                  Featured Products
                </h2>
              </div>
              <Link
                href="/products?sort=featured"
                className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-teal-600 hover:text-teal-700"
              >
                Shop All →
              </Link>
            </div>
            {bestSellers.length === 0 ? (
              <div className="mt-6 rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                <p className="text-sm font-medium text-slate-700">
                  Products published from the Admin Panel appear here automatically.
                </p>
                <Link
                  href="/products"
                  className="mt-3 inline-block rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  Browse Full Catalog
                </Link>
              </div>
            ) : (
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {bestSellers.map((p) => (
                  <ProductCard key={p.id} product={p} />
                ))}
              </div>
            )}
          </Container>
        </section>

        {/* Promotional Banners (Admin Marketing) */}
        {promoBanners.length > 0 && (
          <section>
            <Container className="max-w-7xl">
              <div className="grid gap-4 md:grid-cols-2">
                {promoBanners.map((banner) => (
                  <Link
                    key={banner.id}
                    href={banner.linkUrl ?? "/products"}
                    className="group flex items-center justify-between rounded-2xl bg-gradient-to-r from-slate-900 to-teal-900 p-6 text-white shadow-md transition hover:shadow-lg"
                  >
                    <div>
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
                    <span className="rounded-full bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white transition group-hover:bg-teal-600">
                      Explore →
                    </span>
                  </Link>
                ))}
              </div>
            </Container>
          </section>
        )}

        {/* New Arrivals */}
        {newArrivals.length > 0 && (
          <section className="border-t border-slate-100 bg-slate-50/50 py-12">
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
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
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
              <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4 lg:grid-cols-6">
                {brands.map((brand) => (
                  <Link
                    key={brand.id}
                    href={`/products?brandSlug=${encodeURIComponent(brand.slug)}`}
                    className="group flex flex-col items-center justify-center rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm transition hover:-translate-y-0.5 hover:border-teal-600 hover:shadow-md"
                  >
                    <span className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-50 text-sm font-bold text-teal-800 ring-1 ring-teal-200">
                      {brand.name.slice(0, 2).toUpperCase()}
                    </span>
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
        {trending.length > 0 && (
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
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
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

        {/* Storefront Value Propositions */}
        <section className="border-t border-slate-200 bg-slate-50 py-12">
          <Container className="max-w-7xl">
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  GST Billing
                </p>
                <h3 className="mt-1 font-semibold text-slate-900">
                  100% Tax Invoice Ready
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Instant GST-compliant invoice generation for personal and B2B electrical orders.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  Pan-India Shipping
                </p>
                <h3 className="mt-1 font-semibold text-slate-900">
                  Live PIN Serviceability
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Tracked courier dispatch via Shiprocket with real-time AWB status updates.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  Secure Checkout
                </p>
                <h3 className="mt-1 font-semibold text-slate-900">
                  UPI, Cards &amp; Netbanking
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Protected Razorpay payment verification with server-side stock reservation.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                  Warranty &amp; Returns
                </p>
                <h3 className="mt-1 font-semibold text-slate-900">
                  Hassle-Free Support
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Manufacturer warranty coverage and transparent return tracking from your account.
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
