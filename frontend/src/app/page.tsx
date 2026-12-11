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

const CARD_THEMES = [
  {
    bg: "from-white via-white to-emerald-50/50",
    pill: "bg-emerald-100/80 text-emerald-900",
    blob: "bg-emerald-100/70",
    corner: "bg-emerald-200/60",
    arrow: "bg-emerald-100/80 text-emerald-900 group-hover:bg-teal-700 group-hover:text-white",
    spark: "text-emerald-400",
  },
  {
    bg: "from-white via-white to-amber-50/55",
    pill: "bg-amber-100/80 text-amber-900",
    blob: "bg-amber-100/70",
    corner: "bg-amber-200/60",
    arrow: "bg-amber-100/80 text-amber-900 group-hover:bg-teal-700 group-hover:text-white",
    spark: "text-amber-400",
  },
  {
    bg: "from-white via-white to-teal-50/55",
    pill: "bg-teal-100/80 text-teal-900",
    blob: "bg-teal-100/70",
    corner: "bg-teal-200/60",
    arrow: "bg-teal-100/80 text-teal-900 group-hover:bg-teal-700 group-hover:text-white",
    spark: "text-teal-400",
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
        <section className="relative overflow-hidden border-b border-teal-900/60 bg-gradient-to-br from-[#031b23] via-[#06333f] to-[#0a4b56] text-white">
          {/* Glowing Cyan/Teal Atmospheric Waves & Studio Highlights */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-teal-400/15 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute right-10 top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full bg-cyan-400/20 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -bottom-24 left-1/4 h-48 w-[55%] rounded-full bg-gradient-to-r from-teal-400/25 via-cyan-300/20 to-emerald-400/15 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-teal-300/50 to-transparent"
          />
          <Container className="relative max-w-7xl py-7 md:py-9">
            {activeHero ? (
              <div className="grid items-center gap-8 md:grid-cols-2">
                <div>
                  <h1 className="text-3xl font-bold tracking-tight text-white md:text-4xl">
                    {activeHero.title}
                  </h1>
                  {activeHero.subtitle && (
                    <p className="mt-3 text-base text-slate-200">
                      {activeHero.subtitle}
                    </p>
                  )}
                  <div className="mt-6 flex gap-3">
                    <Link
                      href={activeHero.linkUrl ?? "/products"}
                      className="rounded-full bg-[#3ee8c4] px-6 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-teal-400/20 transition hover:bg-[#5ef0d1]"
                    >
                      Explore Catalog
                    </Link>
                  </div>
                </div>
                <img
                  src={activeHero.imageUrl}
                  alt={activeHero.title}
                  className="h-52 w-full rounded-2xl border border-white/15 object-cover shadow-xl md:h-64"
                />
              </div>
            ) : (
              <div className="grid items-center gap-6 lg:grid-cols-12">
                <div className="max-w-2xl lg:col-span-6">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                      Industrial &amp; Consumer Electronics
                    </span>
                    <span className="h-0.5 w-8 rounded-full bg-[#45e8c7]" />
                  </div>

                  <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.08]">
                    Precision Electrical
                    <br />
                    Components &amp;
                    <br />
                    <span className="text-[#45e8c7]">Audio Systems</span>
                  </h1>
                  <p className="mt-3 max-w-lg text-sm leading-relaxed text-slate-200/90">
                    Browse certified cables, switchgear, power solutions, and
                    pro-grade audio equipment sourced directly from our live
                    catalog.
                  </p>

                  {/* 4 Inline Trust Badges */}
                  <div className="mt-5 grid grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:items-center sm:gap-5">
                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/5 text-white">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                          <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                          <path d="m9 12 2 2 4-4" />
                        </svg>
                      </span>
                      <div className="text-[11px] font-medium leading-tight text-slate-100">
                        Certified
                        <br />
                        Products
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/5 text-white">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                          <path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2" />
                          <path d="M15 18H9" />
                          <path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14" />
                          <circle cx="17" cy="18" r="2" />
                          <circle cx="7" cy="18" r="2" />
                        </svg>
                      </span>
                      <div className="text-[11px] font-medium leading-tight text-slate-100">
                        Fast &amp; Reliable
                        <br />
                        Delivery
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/5 text-white">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                          <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
                          <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z" />
                        </svg>
                      </span>
                      <div className="text-[11px] font-medium leading-tight text-slate-100">
                        Expert
                        <br />
                        Support
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/5 text-white">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4">
                          <path d="M12 2l2.4 4.8L20 7.6l-4 3.9.9 5.5-4.9-2.6L7.1 17l.9-5.5-4-3.9 5.6-.8L12 2z" />
                        </svg>
                      </span>
                      <div className="text-[11px] font-medium leading-tight text-slate-100">
                        Quality
                        <br />
                        Assured
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href="/categories"
                      className="inline-flex items-center gap-2 rounded-full bg-[#3ee8c4] px-6 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-teal-400/20 transition hover:bg-[#5ef0d1]"
                    >
                      <span>Browse Categories</span>
                      <span aria-hidden="true">→</span>
                    </Link>
                    <Link
                      href="/products"
                      className="rounded-full border border-white/35 bg-white/5 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur-sm transition hover:bg-white/15"
                    >
                      View All Products
                    </Link>
                  </div>
                </div>

                {/* Right: Clean AnimatedHeroShowcase */}
                <div className="relative lg:col-span-6">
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
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {DEFAULT_CATEGORY_CARDS.map((card, idx) => {
                  const theme = CARD_THEMES[idx % CARD_THEMES.length];
                  return (
                    <Link
                      key={card.id}
                      href={card.href}
                      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-b ${theme.bg} p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-teal-400/60 hover:shadow-xl`}
                    >
                      {/* Top Pill & Heart Icon */}
                      <div className="relative z-10 flex items-center justify-between">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${theme.pill}`}
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          >
                            <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
                          </svg>
                          {card.tag}
                        </span>
                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition group-hover:text-teal-700"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            className="h-4 w-4"
                          >
                            <path d="M20.42 4.58a5.4 5.4 0 0 0-7.65 0l-.77.78-.77-.78a5.4 5.4 0 0 0-7.65 0C1.46 6.7 1.33 10.28 4 13l8 8 8-8c2.67-2.72 2.54-6.3.42-8.42Z" />
                          </svg>
                        </span>
                      </div>

                      {/* Center Floating Product Visual over Soft Splash */}
                      <div className="relative my-2.5 flex h-24 items-center justify-center">
                        <div
                          aria-hidden="true"
                          className={`absolute h-20 w-32 rounded-[44%_56%_62%_38%/48%_44%_56%_52%] ${theme.blob} blur-[1px] transition-transform duration-300 group-hover:scale-105`}
                        />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={card.image}
                          alt={card.name}
                          className="relative z-10 h-20 w-full object-contain drop-shadow-[0_10px_14px_rgba(15,23,42,0.16)] transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>

                      {/* Bottom Title, Subtitle & Circular Arrow */}
                      <div className="relative z-10">
                        <h3 className="text-base font-extrabold tracking-tight text-slate-900 group-hover:text-teal-800">
                          {card.name}
                        </h3>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                          {card.description}
                        </p>
                        <div className="mt-2.5">
                          <span
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition ${theme.arrow}`}
                          >
                            →
                          </span>
                        </div>
                      </div>

                      {/* Decorative Bottom-Right Corner Accent */}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute -bottom-7 -right-7 h-16 w-16 rounded-full ${theme.corner}`}
                      />
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                {categories.map((cat, idx) => {
                  const theme = CARD_THEMES[idx % CARD_THEMES.length];
                  return (
                    <Link
                      key={cat.id}
                      href={`/categories/${cat.fullPath}`}
                      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-b ${theme.bg} p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-teal-400/60 hover:shadow-xl`}
                    >
                      {/* Top Pill & Heart Icon */}
                      <div className="relative z-10 flex items-center justify-between">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${theme.pill}`}
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="currentColor"
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          >
                            <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
                          </svg>
                          {cat.children.length > 0 ? cat.children[0].name : "Category"}
                        </span>
                        <span
                          aria-hidden="true"
                          className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition group-hover:text-teal-700"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.9"
                            className="h-4 w-4"
                          >
                            <path d="M20.42 4.58a5.4 5.4 0 0 0-7.65 0l-.77.78-.77-.78a5.4 5.4 0 0 0-7.65 0C1.46 6.7 1.33 10.28 4 13l8 8 8-8c2.67-2.72 2.54-6.3.42-8.42Z" />
                          </svg>
                        </span>
                      </div>

                      {/* Center Floating Product Visual over Soft Splash */}
                      <div className="relative my-2.5 flex h-24 items-center justify-center">
                        <div
                          aria-hidden="true"
                          className={`absolute h-20 w-32 rounded-[44%_56%_62%_38%/48%_44%_56%_52%] ${theme.blob} blur-[1px] transition-transform duration-300 group-hover:scale-105`}
                        />
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={getCategoryImage(cat)}
                          alt={cat.name}
                          className="relative z-10 h-20 w-full object-contain drop-shadow-[0_10px_14px_rgba(15,23,42,0.16)] transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>

                      {/* Bottom Title, Subtitle & Circular Arrow */}
                      <div className="relative z-10">
                        <h3 className="text-base font-extrabold tracking-tight text-slate-900 group-hover:text-teal-800">
                          {cat.name}
                        </h3>
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-600">
                          {cat.description ?? "Explore certified products in this category."}
                        </p>
                        <div className="mt-2.5">
                          <span
                            className={`inline-flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold transition ${theme.arrow}`}
                          >
                            →
                          </span>
                        </div>
                      </div>

                      {/* Decorative Bottom-Right Corner Accent */}
                      <div
                        aria-hidden="true"
                        className={`pointer-events-none absolute -bottom-7 -right-7 h-16 w-16 rounded-full ${theme.corner}`}
                      />
                    </Link>
                  );
                })}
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
