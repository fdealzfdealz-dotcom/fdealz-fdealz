"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { BrandLogoMark } from "@/components/brand/BrandLogoMark";
import { Logo } from "@/components/brand/Logo";
import { Container } from "@/components/Container";
import { useStoreSettings } from "@/components/StoreContact";
import { useAuth } from "@/hooks";
import { brandService, categoryService, productService } from "@/services";
import { useStorefront } from "@/store";
import type { Brand, CategoryTreeNode, ProductDetail } from "@/types";
import { env, formatINR } from "@/utils";
import { productImageUrl } from "@/utils/productImage";
import { DesktopMegaMenu } from "./DesktopMegaMenu";
import { MobileCategoryNav } from "./MobileCategoryNav";
import { SearchSuggestions } from "./SearchSuggestions";

const STORE_NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Categories", href: "/categories" },
  { label: "Shop", href: "/products" },
  { label: "Brands", href: "/products?sort=featured" },
  { label: "Deals", href: "/products?minDiscount=1" },
  { label: "Track Order", href: "/dashboard" },
];

const SHOP_TABS = [
  {
    id: "hot" as const,
    label: "Hot Sales",
    subtitle: "Top-selling & best-value deals",
    href: "/products?sort=best_selling",
    badge: "HOT",
    badgeClass: "bg-rose-100 text-rose-700",
  },
  {
    id: "trending" as const,
    label: "Trending Products",
    subtitle: "Most popular right now",
    href: "/products?isTrending=true",
    badge: "TRENDING",
    badgeClass: "bg-amber-100 text-amber-800",
  },
  {
    id: "new" as const,
    label: "Newly Listed",
    subtitle: "Fresh arrivals in stock",
    href: "/products?sort=newest",
    badge: "NEW",
    badgeClass: "bg-teal-100 text-teal-800",
  },
];

const PRODUCT_QUICK_LINKS = [
  { label: "All Products", href: "/products", icon: "grid" },
  { label: "Featured Deals", href: "/products?sort=featured", icon: "tag" },
  { label: "New Arrivals", href: "/products?sort=newest", icon: "sparkle" },
  { label: "Best Selling", href: "/products?sort=best_selling", icon: "flame" },
  { label: "Top Rated", href: "/products?sort=rating", icon: "star" },
] as const;

function NavMiniIcon({ kind, className = "h-3.5 w-3.5" }: { kind: string; className?: string }) {
  const k = kind.toLowerCase();
  let path = (
    <>
      <rect x="4" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" />
      <rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" />
      <rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5" />
    </>
  );

  if (k === "flame" || k === "hot") {
    path = (
      <path d="M12 2.5c1.5 3.2 4.5 4.8 4.5 8.2a4.5 4.5 0 1 1-9 0c0-1.6.7-3.1 1.8-4.2.2 1.4 1 2.2 1.8 2.4-.5-2.1-.1-4.3.9-6.4Z" />
    );
  } else if (k === "trending") {
    path = (
      <>
        <polyline points="22 7 13.5 15.5 8.5 10.5 2 17" />
        <polyline points="16 7 22 7 22 13" />
      </>
    );
  } else if (k === "sparkle" || k === "new") {
    path = (
      <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" />
    );
  } else if (k === "tag") {
    path = (
      <>
        <path d="M12 2H4a2 2 0 0 0-2 2v8l9.3 9.3a2 2 0 0 0 2.8 0l7.2-7.2a2 2 0 0 0 0-2.8L12 2Z" />
        <circle cx="7" cy="7" r="1.2" />
      </>
    );
  } else if (k === "star") {
    path = (
      <polygon points="12 2.5 14.9 8.4 21.4 9.3 16.7 13.9 17.8 20.4 12 17.3 6.2 20.4 7.3 13.9 2.6 9.3 9.1 8.4 12 2.5" />
    );
  } else if (/cable|wire|usb|hdmi|ethernet|connector|adapter/.test(k)) {
    path = (
      <>
        <path d="M12 22v-5" />
        <path d="M9 8V2" />
        <path d="M15 8V2" />
        <path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z" />
      </>
    );
  } else if (/power|battery|psu|ups|charger|electrical|switch|socket|mcb/.test(k)) {
    path = <polygon points="13 2 4 14 11 14 10 22 20 10 13 10 13 2" />;
  } else if (/cpu|processor|motherboard|ram|memory|ic|chip|server|embedded/.test(k)) {
    path = (
      <>
        <rect x="6" y="6" width="12" height="12" rx="2" />
        <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
      </>
    );
  } else if (/monitor|display|screen|laptop|desktop|computer|system|gaming/.test(k)) {
    path = (
      <>
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <path d="M8 21h8M12 17v4" />
      </>
    );
  } else if (/network|wifi|router|security|surveillance/.test(k)) {
    path = (
      <>
        <path d="M5 12.55a11 11 0 0 1 14.08 0" />
        <path d="M1.42 9a16 16 0 0 1 21.16 0" />
        <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
        <circle cx="12" cy="20" r="1" />
      </>
    );
  } else if (/audio|sound|speaker|headphone|mic/.test(k)) {
    path = (
      <>
        <path d="M3 18v-6a9 9 0 0 1 18 0v6" />
        <path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3Z" />
        <path d="M3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3Z" />
      </>
    );
  } else if (/storage|disk|drive|ssd|hdd|optical/.test(k)) {
    path = (
      <>
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <path d="M3 13h18" />
        <circle cx="8" cy="16.5" r="1" />
      </>
    );
  } else if (/cool|fan|thermal|case|enclosure/.test(k)) {
    path = (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="2.2" />
        <path d="M12 3v6.8M19.8 16.5 13.9 13.1M4.2 16.5l5.9-3.4" />
      </>
    );
  } else if (/tool|repair|test|print|office|peripheral|keyboard|mouse/.test(k)) {
    path = (
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z" />
    );
  }

  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`flex-shrink-0 ${className}`}
      aria-hidden="true"
    >
      {path}
    </svg>
  );
}

export function SiteHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { cartCount, wishlistCount, compareIds } = useStorefront();
  const { supportPhone, whatsappNumber } = useStoreSettings();
  const topPhone = (supportPhone || whatsappNumber || "").trim();
  const topTelHref = topPhone
    ? `tel:${topPhone.replace(/[^+\d]/g, "")}`
    : "";

  const [tree, setTree] = useState<CategoryTreeNode[]>([]);
  const [navProducts, setNavProducts] = useState<ProductDetail[]>([]);
  const [hotSalesProducts, setHotSalesProducts] = useState<ProductDetail[]>([]);
  const [trendingProducts, setTrendingProducts] = useState<ProductDetail[]>([]);
  const [newlyListedProducts, setNewlyListedProducts] = useState<ProductDetail[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [openNavMenu, setOpenNavMenu] = useState<
    "categories" | "products" | "shop" | "brands" | null
  >(null);
  const [activeShopTab, setActiveShopTab] = useState<"hot" | "trending" | "new">(
    "hot"
  );
  const [brandsOpen, setBrandsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setOpenNavMenu(null);
    setBrandsOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (searchOpen) {
      searchInputRef.current?.focus();
    }
  }, [searchOpen]);

  useEffect(() => {
    categoryService
      .getCustomerTree()
      .then((res) => setTree(res.data ?? []))
      .catch(() => setTree([]));

    productService
      .listPublic({ limit: 6 })
      .then((res) => setNavProducts(res.data?.items ?? []))
      .catch(() => setNavProducts([]));

    productService
      .listPublic({ sort: "best_selling", limit: 4 })
      .then((res) => setHotSalesProducts(res.data?.items ?? []))
      .catch(() => setHotSalesProducts([]));

    productService
      .listPublic({ isTrending: true, limit: 4 })
      .then((res) => setTrendingProducts(res.data?.items ?? []))
      .catch(() => setTrendingProducts([]));

    productService
      .listPublic({ sort: "newest", limit: 4 })
      .then((res) => setNewlyListedProducts(res.data?.items ?? []))
      .catch(() => setNewlyListedProducts([]));

    brandService
      .listPublic(12)
      .then((res) => setBrands(res.data?.items ?? []))
      .catch(() => setBrands([]));
  }, []);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/products?search=${encodeURIComponent(q)}` : "/products");
    setSearchOpen(false);
  }

  return (
    <>
      {/* Top announcement bar (scrolls with page, not sticky) */}
      <div
        className="relative overflow-hidden bg-slate-900 bg-cover bg-center text-[11px] text-white"
        style={{ backgroundImage: "url('/images/announcement-wire-bg.jpg')" }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/35 via-slate-950/55 to-slate-950/35"
        />
        <Container
          className={`relative z-10 flex max-w-7xl flex-wrap items-center gap-2 py-1.5 ${
            topPhone ? "justify-between" : "justify-center"
          }`}
        >
          <Link
            href="/products"
            className="inline-flex min-w-0 items-center gap-1.5 truncate font-medium tracking-wide text-white/95 transition hover:text-teal-200"
          >
            <span className="truncate">
              Pan-India Delivery · Genuine Electrical &amp; Audio Components ·
              GST Invoice Included
            </span>
            <span aria-hidden="true" className="text-teal-300">
              ›
            </span>
          </Link>
          {topPhone && (
            <a
              href={topTelHref}
              className="inline-flex flex-shrink-0 items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-0.5 font-semibold tracking-wide text-teal-200 ring-1 ring-white/15 transition hover:bg-white/20 hover:text-white"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-3 w-3"
                aria-hidden="true"
              >
                <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z" />
              </svg>
              <span>{topPhone}</span>
            </a>
          )}
        </Container>
      </div>

      <header className="sticky top-0 z-40 border-b border-teal-900/10 bg-white/95 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.08)] backdrop-blur-md">
        {/* Crisp brand-color top accent hairline */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-slate-900 via-teal-600 to-slate-900"
        />
        {/* Subtle low-opacity animated power-supply pulse */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden opacity-[0.14]"
        >
          <svg
            viewBox="0 0 1440 110"
            preserveAspectRatio="none"
            className="h-full w-full"
            fill="none"
          >
            <defs>
              <filter
                id="wire-glow"
                x="-10%"
                y="-40%"
                width="120%"
                height="180%"
              >
                <feGaussianBlur stdDeviation="2.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {/* Base copper/teal circuit wire traces */}
            <path
              d="M0 32 H260 L292 52 H640 L672 30 H1020 L1052 52 H1440"
              stroke="#0f766e"
              strokeOpacity="0.35"
              strokeWidth="1.5"
            />
            <path
              d="M0 78 H380 L410 62 H860 L892 80 H1440"
              stroke="#0f766e"
              strokeOpacity="0.25"
              strokeWidth="1.2"
            />

            {/* Subtle circuit junction nodes */}
            <circle
              cx="292"
              cy="52"
              r="2.5"
              fill="#0f766e"
              fillOpacity="0.45"
            />
            <circle
              cx="672"
              cy="30"
              r="2.5"
              fill="#0f766e"
              fillOpacity="0.45"
            />
            <circle
              cx="1052"
              cy="52"
              r="2.5"
              fill="#0f766e"
              fillOpacity="0.45"
            />
            <circle cx="410" cy="62" r="2" fill="#0f766e" fillOpacity="0.4" />
            <circle cx="892" cy="80" r="2" fill="#0f766e" fillOpacity="0.4" />

            {/* Animated power supply current pulses */}
            <path
              d="M0 32 H260 L292 52 H640 L672 30 H1020 L1052 52 H1440"
              stroke="#14b8a6"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeDasharray="65 295"
              filter="url(#wire-glow)"
              className="animate-wire-pulse"
            />
            <path
              d="M0 78 H380 L410 62 H860 L892 80 H1440"
              stroke="#0d9488"
              strokeWidth="2"
              strokeLinecap="round"
              strokeDasharray="48 312"
              filter="url(#wire-glow)"
              className="animate-wire-pulse-slow"
            />
          </svg>
        </div>

        {/* Main single-line navbar */}
        <Container className="relative z-40 max-w-7xl py-2.5">
          <div className="flex flex-wrap items-center justify-between gap-3 lg:flex-nowrap">
            {/* Logo + Mobile Menu */}
            <div className="flex items-center gap-3">
              <MobileCategoryNav tree={tree} links={STORE_NAV_LINKS} />
              <Link
                href="/"
                className="flex flex-shrink-0 items-center transition hover:opacity-90"
                aria-label={`${env.appName} home`}
              >
                <Logo className="h-7 sm:h-9" />
              </Link>
            </div>

            {/* Primary Navigation Links — Premium Pill Track */}
            <nav
              aria-label="Primary Navigation"
              className="hidden items-center gap-1 rounded-full border border-slate-200/80 bg-slate-50/90 p-1 shadow-inner lg:flex"
            >
              {STORE_NAV_LINKS.map((item) => {
                const baseHref = item.href.split("?")[0];
                const isActive =
                  baseHref === "/"
                    ? pathname === "/"
                    : pathname.startsWith(baseHref) && !item.href.includes("?");

                if (item.label === "Categories") {
                  return (
                    <div
                      key={item.href}
                      className="relative"
                      onMouseEnter={() => setOpenNavMenu("categories")}
                      onMouseLeave={() => setOpenNavMenu(null)}
                    >
                      <Link
                        href={item.href}
                        onClick={() => setOpenNavMenu(null)}
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                          isActive
                            ? "bg-teal-700 text-white shadow-sm"
                            : "text-slate-700 hover:bg-white hover:text-teal-700 hover:shadow-sm"
                        }`}
                      >
                        {item.label}
                        <span className="text-[10px] opacity-75">▾</span>
                      </Link>

                      {openNavMenu === "categories" && (
                        <div className="absolute left-0 top-full z-50 w-[680px] max-w-[92vw] pt-2">
                          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl ring-1 ring-slate-900/5">
                            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2.5">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                                Browse Categories
                              </span>
                              <Link
                                href="/categories"
                                onClick={() => setOpenNavMenu(null)}
                                className="text-xs font-semibold text-teal-700 hover:text-teal-900"
                              >
                                View All →
                              </Link>
                            </div>
                            {tree.length === 0 ? (
                              <p className="py-3 text-xs text-slate-500">
                                No categories available.
                              </p>
                            ) : (
                              <div className="grid max-h-[65vh] grid-cols-2 gap-x-5 gap-y-4 overflow-y-auto pr-1 sm:grid-cols-3">
                                {tree.map((cat) => (
                                  <div key={cat.id} className="min-w-0 space-y-1.5">
                                    <Link
                                      href={`/categories/${cat.fullPath}`}
                                      onClick={() => setOpenNavMenu(null)}
                                      className="group flex items-center gap-2 rounded-lg px-1.5 py-1 text-xs font-bold text-slate-900 transition hover:bg-teal-50/70 hover:text-teal-700"
                                    >
                                      <span className="text-teal-700 transition-transform group-hover:scale-110">
                                        <NavMiniIcon kind={cat.name} />
                                      </span>
                                      <span className="truncate">{cat.name}</span>
                                    </Link>
                                    {cat.children.length > 0 && (
                                      <ul className="space-y-0.5 pl-2">
                                        {cat.children.slice(0, 4).map((sub) => (
                                          <li key={sub.id}>
                                            <Link
                                              href={`/categories/${sub.fullPath}`}
                                              onClick={() => setOpenNavMenu(null)}
                                              className="group flex items-center gap-2 rounded-md px-1.5 py-1 text-[11px] font-medium text-slate-600 transition hover:bg-slate-50 hover:text-teal-700"
                                            >
                                              <span className="text-slate-400 transition-colors group-hover:text-teal-600">
                                                <NavMiniIcon
                                                  kind={sub.name}
                                                  className="h-3 w-3"
                                                />
                                              </span>
                                              <span className="truncate">
                                                {sub.name}
                                              </span>
                                            </Link>
                                          </li>
                                        ))}
                                        {cat.children.length > 4 && (
                                          <li>
                                            <Link
                                              href={`/categories/${cat.fullPath}`}
                                              onClick={() => setOpenNavMenu(null)}
                                              className="block px-1.5 py-0.5 text-[11px] font-semibold text-teal-700 hover:text-teal-900"
                                            >
                                              +{cat.children.length - 4} more
                                            </Link>
                                          </li>
                                        )}
                                      </ul>
                                    )}
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                if (item.label === "Products") {
                  return (
                    <div
                      key={item.href}
                      className="relative"
                      onMouseEnter={() => setOpenNavMenu("products")}
                      onMouseLeave={() => setOpenNavMenu(null)}
                    >
                      <Link
                        href={item.href}
                        onClick={() => setOpenNavMenu(null)}
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                          isActive
                            ? "bg-teal-700 text-white shadow-sm"
                            : "text-slate-700 hover:bg-white hover:text-teal-700 hover:shadow-sm"
                        }`}
                      >
                        {item.label}
                        <span className="text-[10px] opacity-75">▾</span>
                      </Link>

                      {openNavMenu === "products" && (
                        <div className="absolute left-0 top-full z-50 w-[560px] max-w-[92vw] pt-2">
                          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl ring-1 ring-slate-900/5">
                            <div className="grid gap-4 sm:grid-cols-[170px_minmax(0,1fr)]">
                              <div className="border-b border-slate-100 pb-3 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-3">
                                <p className="mb-2 text-[11px] font-bold uppercase tracking-wider text-teal-700">
                                  Shop By
                                </p>
                                <ul className="space-y-1">
                                  {PRODUCT_QUICK_LINKS.map((qLink) => (
                                    <li key={qLink.href}>
                                      <Link
                                        href={qLink.href}
                                        onClick={() => setOpenNavMenu(null)}
                                        className="group flex items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-teal-50 hover:text-teal-700"
                                      >
                                        <span className="text-slate-400 transition-colors group-hover:text-teal-700">
                                          <NavMiniIcon kind={qLink.icon} />
                                        </span>
                                        <span>{qLink.label}</span>
                                      </Link>
                                    </li>
                                  ))}
                                </ul>
                              </div>

                              <div className="min-w-0 overflow-hidden">
                                <div className="mb-2 flex items-center justify-between">
                                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                                    Popular Products
                                  </p>
                                  <Link
                                    href="/products"
                                    onClick={() => setOpenNavMenu(null)}
                                    className="text-xs font-semibold text-teal-700 hover:text-teal-900"
                                  >
                                    View All →
                                  </Link>
                                </div>
                                {navProducts.length === 0 ? (
                                  <p className="py-3 text-xs text-slate-500">
                                    Browse our full catalog.
                                  </p>
                                ) : (
                                  <ul className="space-y-1.5 overflow-hidden">
                                    {navProducts.map((p) => {
                                      const thumb = productImageUrl(
                                        p.images?.[0]?.url
                                      );
                                      return (
                                        <li key={p.id} className="min-w-0">
                                          <Link
                                            href={`/products/${p.slug}`}
                                            onClick={() => setOpenNavMenu(null)}
                                            className="flex min-w-0 items-center gap-2.5 rounded-lg p-1.5 transition hover:bg-slate-50"
                                          >
                                            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center overflow-hidden rounded-md border border-slate-100 bg-white">
                                              {thumb ? (
                                                // eslint-disable-next-line @next/next/no-img-element
                                                <img
                                                  src={thumb}
                                                  alt=""
                                                  className="h-full w-full object-contain"
                                                />
                                              ) : (
                                                <span className="text-[10px] text-slate-300">
                                                  •
                                                </span>
                                              )}
                                            </span>
                                            <span className="min-w-0 flex-1">
                                              <span className="block truncate text-xs font-semibold text-slate-800">
                                                {p.name}
                                              </span>
                                              <span className="block text-[11px] font-bold text-teal-700">
                                                {formatINR(p.basePrice)}
                                              </span>
                                            </span>
                                          </Link>
                                        </li>
                                      );
                                    })}
                                  </ul>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                if (item.label === "Shop") {
                  const activeTabMeta =
                    SHOP_TABS.find((t) => t.id === activeShopTab) ?? SHOP_TABS[0];
                  const rawCollection =
                    activeShopTab === "hot"
                      ? hotSalesProducts
                      : activeShopTab === "trending"
                        ? trendingProducts
                        : newlyListedProducts;
                  const shopItems = (
                    rawCollection.length > 0 ? rawCollection : navProducts
                  ).slice(0, 4);

                  return (
                    <div
                      key={item.href}
                      className="relative"
                      onMouseEnter={() => setOpenNavMenu("shop")}
                      onMouseLeave={() => setOpenNavMenu(null)}
                    >
                      <Link
                        href={item.href}
                        onClick={() => setOpenNavMenu(null)}
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                          isActive || openNavMenu === "shop"
                            ? "bg-teal-700 text-white shadow-sm"
                            : "text-slate-700 hover:bg-white hover:text-teal-700 hover:shadow-sm"
                        }`}
                      >
                        {item.label}
                        <span className="text-[10px] opacity-75">▾</span>
                      </Link>

                      {openNavMenu === "shop" && (
                        <div className="absolute left-1/2 top-full z-50 w-[640px] max-w-[92vw] -translate-x-1/2 pt-2">
                          <div className="overflow-hidden rounded-2xl border border-teal-200/80 bg-white/95 p-4 shadow-2xl ring-1 ring-slate-900/5 backdrop-blur-md">
                            <div className="grid gap-4 sm:grid-cols-[210px_minmax(0,1fr)]">
                              {/* Left Collection Selector */}
                              <div className="space-y-1.5 border-b border-slate-100 pb-3 sm:border-b-0 sm:border-r sm:pb-0 sm:pr-3">
                                <p className="mb-2 px-2 text-[11px] font-bold uppercase tracking-wider text-teal-700">
                                  Curated Collections
                                </p>
                                {SHOP_TABS.map((tab) => {
                                  const selected = activeShopTab === tab.id;
                                  return (
                                    <Link
                                      key={tab.id}
                                      href={tab.href}
                                      onMouseEnter={() => setActiveShopTab(tab.id)}
                                      onClick={() => setOpenNavMenu(null)}
                                      className={`group block rounded-xl border px-3 py-2.5 transition-all duration-200 ${
                                        selected
                                          ? "border-teal-200 bg-gradient-to-r from-teal-50 to-emerald-50/60 shadow-sm"
                                          : "border-transparent hover:border-slate-100 hover:bg-slate-50"
                                      }`}
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <span
                                          className={`flex items-center gap-1.5 text-xs font-bold transition-colors ${
                                            selected
                                              ? "text-teal-800"
                                              : "text-slate-800 group-hover:text-teal-700"
                                          }`}
                                        >
                                          <span
                                            className={
                                              selected
                                                ? "text-teal-700"
                                                : "text-slate-400 group-hover:text-teal-700"
                                            }
                                          >
                                            <NavMiniIcon kind={tab.id} />
                                          </span>
                                          <span>{tab.label}</span>
                                        </span>
                                        <span
                                          className={`rounded-full px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide ${tab.badgeClass}`}
                                        >
                                          {tab.badge}
                                        </span>
                                      </div>
                                      <p className="mt-0.5 text-[11px] text-slate-500">
                                        {tab.subtitle}
                                      </p>
                                    </Link>
                                  );
                                })}
                              </div>

                              {/* Right Product Grid with Hover Effect */}
                              <div className="min-w-0 overflow-hidden">
                                <div className="mb-2.5 flex items-center justify-between">
                                  <div>
                                    <p className="text-xs font-bold text-slate-900">
                                      {activeTabMeta.label}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                      {activeTabMeta.subtitle}
                                    </p>
                                  </div>
                                  <Link
                                    href={activeTabMeta.href}
                                    onClick={() => setOpenNavMenu(null)}
                                    className="rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-800 transition hover:bg-teal-100"
                                  >
                                    View All →
                                  </Link>
                                </div>

                                {shopItems.length === 0 ? (
                                  <p className="py-6 text-center text-xs text-slate-500">
                                    Explore our catalog for latest products.
                                  </p>
                                ) : (
                                  <div className="grid grid-cols-2 gap-2.5">
                                    {shopItems.map((p) => {
                                      const thumb = productImageUrl(
                                        p.images?.[0]?.url
                                      );
                                      const hasDiscount =
                                        p.compareAtPrice &&
                                        Number(p.compareAtPrice) >
                                          Number(p.basePrice);
                                      return (
                                        <Link
                                          key={p.id}
                                          href={`/products/${p.slug}`}
                                          onClick={() => setOpenNavMenu(null)}
                                          className="group relative flex items-center gap-2.5 rounded-xl border border-slate-100 bg-slate-50/50 p-2 transition-all duration-200 hover:-translate-y-0.5 hover:border-teal-200 hover:bg-white hover:shadow-md"
                                        >
                                          <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center overflow-hidden rounded-lg border border-slate-100 bg-white p-1 transition-transform duration-200 group-hover:scale-105">
                                            {thumb ? (
                                              // eslint-disable-next-line @next/next/no-img-element
                                              <img
                                                src={thumb}
                                                alt=""
                                                className="h-full w-full object-contain"
                                              />
                                            ) : (
                                              <span className="text-[10px] text-slate-300">
                                                •
                                              </span>
                                            )}
                                          </span>
                                          <span className="min-w-0 flex-1">
                                            <span className="line-clamp-2 text-[11px] font-semibold leading-snug text-slate-800 transition-colors group-hover:text-teal-700">
                                              {p.name}
                                            </span>
                                            <span className="mt-0.5 flex items-baseline gap-1.5">
                                              <span className="text-xs font-extrabold text-teal-700">
                                                {formatINR(p.basePrice)}
                                              </span>
                                              {hasDiscount && (
                                                <span className="text-[10px] text-slate-400 line-through">
                                                  {formatINR(p.compareAtPrice!)}
                                                </span>
                                              )}
                                            </span>
                                          </span>
                                        </Link>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                if (item.label === "Brands") {
                  return (
                    <div
                      key={item.href}
                      className="relative"
                      onMouseEnter={() => setOpenNavMenu("brands")}
                      onMouseLeave={() => setOpenNavMenu(null)}
                    >
                      <Link
                        href={item.href}
                        onClick={() => setOpenNavMenu(null)}
                        className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                          openNavMenu === "brands"
                            ? "bg-teal-700 text-white shadow-sm"
                            : "text-slate-700 hover:bg-white hover:text-teal-700 hover:shadow-sm"
                        }`}
                      >
                        {item.label}
                        <span className="text-[10px] opacity-75">▾</span>
                      </Link>

                      {openNavMenu === "brands" && (
                        <div className="absolute left-1/2 top-full z-50 w-[520px] max-w-[92vw] -translate-x-1/2 pt-2">
                          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white/95 p-4 shadow-2xl ring-1 ring-slate-900/5 backdrop-blur-md">
                            <div className="mb-3 flex items-center justify-between border-b border-slate-100 pb-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                                Authorized Brands
                              </span>
                              <Link
                                href="/products"
                                onClick={() => setOpenNavMenu(null)}
                                className="text-xs font-semibold text-teal-700 hover:text-teal-900"
                              >
                                All Products →
                              </Link>
                            </div>
                            {brands.length === 0 ? (
                              <p className="py-3 text-xs text-slate-500">
                                No brands available yet.
                              </p>
                            ) : (
                              <div className="grid max-h-[60vh] grid-cols-2 gap-2 overflow-y-auto sm:grid-cols-3">
                                {brands.map((brand) => (
                                  <Link
                                    key={brand.id}
                                    href={`/products?brandSlug=${encodeURIComponent(brand.slug)}`}
                                    onClick={() => setOpenNavMenu(null)}
                                    className="group flex flex-col items-center justify-center rounded-xl border border-slate-100 bg-slate-50/60 p-2.5 text-center transition hover:-translate-y-0.5 hover:border-teal-200 hover:bg-white hover:shadow-sm"
                                  >
                                    <BrandLogoMark
                                      slug={brand.slug}
                                      name={brand.name}
                                      logoUrl={brand.logoUrl}
                                    />
                                    <span className="mt-1.5 line-clamp-1 text-[11px] font-semibold text-slate-800 group-hover:text-teal-700">
                                      {brand.name}
                                    </span>
                                  </Link>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all ${
                      isActive
                        ? "bg-teal-700 text-white shadow-sm"
                        : "text-slate-700 hover:bg-white hover:text-teal-700 hover:shadow-sm"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Expandable Inline Search Bar (opens within navbar space when icon clicked) */}
            {searchOpen && (
              <form
                onSubmit={handleSearch}
                role="search"
                className="relative order-3 w-full lg:order-none lg:w-60 xl:w-72"
              >
                <div className="flex w-full items-center overflow-hidden rounded-full border border-teal-700 bg-white px-2.5 ring-2 ring-teal-100 transition">
                  <input
                    ref={searchInputRef}
                    type="search"
                    placeholder="Search cables, switches, connectors..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Escape") {
                        setSearchOpen(false);
                      }
                    }}
                    className="w-full bg-transparent py-1.5 pl-1 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  <button
                    type="submit"
                    aria-label="Submit search"
                    className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full text-teal-700 transition hover:bg-teal-50"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    >
                      <circle cx="11" cy="11" r="8" />
                      <path d="m21 21-4.3-4.3" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSearchOpen(false)}
                    aria-label="Close search"
                    title="Close search"
                    className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                  >
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-3.5 w-3.5"
                      aria-hidden="true"
                    >
                      <path d="M18 6 6 18" />
                      <path d="m6 6 12 12" />
                    </svg>
                  </button>
                </div>
                <SearchSuggestions
                  query={searchQuery}
                  onSelect={() => {
                    setSearchOpen(false);
                    setSearchQuery("");
                  }}
                  className="absolute left-0 right-0 top-full mt-2 lg:left-auto lg:w-96"
                />
              </form>
            )}

            {/* Icon-only Actions (Duotone FDealz Logo-Colored Circular Icons) */}
            <div className="order-2 flex items-center gap-2 text-slate-900 lg:order-none">
              {!searchOpen && (
                <button
                  type="button"
                  onClick={() => setSearchOpen(true)}
                  aria-label="Open search"
                  title="Search"
                  className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-50/90 shadow-sm transition hover:bg-teal-50/70"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-[18px] w-[18px]"
                    aria-hidden="true"
                  >
                    <circle cx="11" cy="11" r="7.5" fill="#ccfbf1" />
                    <path d="m20.5 20.5-4.2-4.2" />
                  </svg>
                </button>
              )}
              <Link
                href={isAuthenticated ? "/dashboard" : "/login"}
                aria-label={isAuthenticated ? "Account" : "Sign In"}
                title={isAuthenticated ? "Account" : "Sign In"}
                className="hidden h-9 w-9 sm:flex items-center justify-center rounded-full bg-slate-50/90 shadow-sm transition hover:bg-teal-50/70"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-[18px] w-[18px]"
                  aria-hidden="true"
                >
                  <path d="M19 20a7 7 0 0 0-14 0Z" fill="#ccfbf1" />
                  <circle cx="12" cy="8.5" r="3.5" fill="#ffffff" />
                </svg>
              </Link>

              <Link
                href="/wishlist"
                aria-label={`Wishlist (${wishlistCount})`}
                title="Wishlist"
                className="relative hidden h-9 w-9 sm:flex items-center justify-center rounded-full bg-slate-50/90 shadow-sm transition hover:bg-teal-50/70"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="#99f6e4"
                  stroke="#0f172a"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-[18px] w-[18px]"
                  aria-hidden="true"
                >
                  <path d="M20.42 4.58a5.4 5.4 0 0 0-7.65 0l-.77.78-.77-.78a5.4 5.4 0 0 0-7.65 0C1.46 6.7 1.33 10.28 4 13l8 8 8-8c2.67-2.72 2.54-6.3.42-8.42Z" />
                </svg>
                {wishlistCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal-700 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              {compareIds.length > 0 && (
                <Link
                  href="/compare"
                  aria-label={`Compare (${compareIds.length})`}
                  title={`Compare (${compareIds.length})`}
                  className="relative hidden h-9 w-9 sm:flex items-center justify-center rounded-full bg-slate-50/90 shadow-sm transition hover:bg-teal-50/70"
                >
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="#0f172a"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="h-[18px] w-[18px]"
                    aria-hidden="true"
                  >
                    <path d="M16 3h5v5" />
                    <path d="M8 21H3v-5" />
                    <path d="M21 3l-7 7" />
                    <path d="M3 21l7-7" />
                  </svg>
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal-700 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {compareIds.length}
                  </span>
                </Link>
              )}

              <Link
                href="/cart"
                aria-label={`Cart (${cartCount})`}
                title="Cart"
                className="relative flex h-9 w-9 items-center justify-center rounded-full bg-slate-50/90 shadow-sm transition hover:bg-teal-50/70"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#0f172a"
                  strokeWidth="1.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-[18px] w-[18px]"
                  aria-hidden="true"
                >
                  <path
                    d="M6 6h15l-1.5 8.5a2 2 0 0 1-2 1.5H8.5a2 2 0 0 1-2-1.5L5 3H2"
                    fill="#ccfbf1"
                  />
                  <circle cx="9" cy="20" r="1.4" fill="#0f766e" />
                  <circle cx="18" cy="20" r="1.4" fill="#0f766e" />
                </svg>
                {cartCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-teal-700 px-1 text-[10px] font-bold text-white ring-2 ring-white">
                    {cartCount}
                  </span>
                )}
              </Link>
            </div>
          </div>
        </Container>

        {/* Category mega menu & brands strip: inside the header, so it sticks with it */}
        {pathname !== "/login" &&
        pathname !== "/register" &&
        (tree.length > 0 || brands.length > 0) && (
          <div className="relative z-20 hidden border-t border-slate-200/80 bg-white/95 md:block">
            <Container className="flex max-w-7xl items-center justify-between py-1">
              <div>{tree.length > 0 && <DesktopMegaMenu tree={tree} />}</div>
              <div className="flex items-center gap-5">
                {brands.length > 0 && (
                  <div
                    className="relative"
                    onMouseEnter={() => setBrandsOpen(true)}
                    onMouseLeave={() => setBrandsOpen(false)}
                  >
                    <button
                      type="button"
                      className="whitespace-nowrap py-1 text-xs font-semibold text-slate-700 transition hover:text-teal-700"
                    >
                      Brands ▾
                    </button>
                    {brandsOpen && (
                      <div className="absolute right-0 top-full z-40 w-56 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                        <ul className="space-y-1 text-sm">
                          {brands.map((brand) => (
                            <li key={brand.id}>
                              <Link
                                href={`/products?brandSlug=${encodeURIComponent(brand.slug)}`}
                                className="block rounded px-2 py-1 text-slate-700 hover:bg-teal-50 hover:text-teal-700"
                              >
                                {brand.name}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
                <Link
                  href="/products?sort=featured"
                  className="whitespace-nowrap rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
                >
                  Featured Deals
                </Link>
              </div>
            </Container>
          </div>
        )}
      </header>
    </>
  );
}
