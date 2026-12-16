"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Logo } from "@/components/brand/Logo";
import { getCategoryImage } from "@/components/categories/CategoryCard";
import { useStoreSettings } from "@/components/StoreContact";
import { toWhatsAppDigits } from "@/components/WhatsAppButton";
import { useAuth } from "@/hooks";
import { useStorefront } from "@/store";
import type { CategoryTreeNode } from "@/types";
import { SearchSuggestions } from "./SearchSuggestions";

type NavLink = { label: string; href: string };

const ICON_PROPS = {
  xmlns: "http://www.w3.org/2000/svg",
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.9,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

/** Small line icons for the quick links, keyed by path. */
function LinkIcon({ href }: { href: string }) {
  const path = href.split("?")[0];
  const cls = "h-5 w-5";
  if (href.includes("sort=newest"))
    return (
      <svg {...ICON_PROPS} className={cls}>
        <path d="M12 3l2.2 4.6 5 .7-3.6 3.5.9 5-4.5-2.4-4.5 2.4.9-5L4.8 8.3l5-.7Z" />
      </svg>
    );
  switch (path) {
    case "/":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M3 10.5 12 3l9 7.5" />
          <path d="M5 9.5V21h14V9.5" />
          <path d="M10 21v-6h4v6" />
        </svg>
      );
    case "/categories":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <rect x="3.5" y="3.5" width="7" height="7" rx="1.5" />
          <rect x="13.5" y="3.5" width="7" height="7" rx="1.5" />
          <rect x="3.5" y="13.5" width="7" height="7" rx="1.5" />
          <rect x="13.5" y="13.5" width="7" height="7" rx="1.5" />
        </svg>
      );
    case "/products":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M5 8h14l-1.2 11.2a2 2 0 0 1-2 1.8H8.2a2 2 0 0 1-2-1.8Z" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" />
        </svg>
      );
    case "/pages/about":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </svg>
      );
    case "/pages/contact":
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="M4 5h16v11H8l-4 4Z" />
          <path d="M8 10h8M8 13h5" />
        </svg>
      );
    default:
      return (
        <svg {...ICON_PROPS} className={cls}>
          <path d="m9 6 6 6-6 6" />
        </svg>
      );
  }
}

function Chevron({ open }: { open: boolean }) {
  return (
    <svg
      {...ICON_PROPS}
      strokeWidth={2.2}
      className={`h-4 w-4 transition-transform duration-200 ${open ? "rotate-180" : ""}`}
    >
      <path d="m6 9 6 6 6-6" />
    </svg>
  );
}

function isActiveLink(href: string, pathname: string) {
  if (href.includes("?")) return false;
  return href === "/" ? pathname === "/" : pathname.startsWith(href);
}

/** One top-level category: image row that expands to its subcategories. */
function CategoryAccordion({
  node,
  open,
  onToggle,
  onNavigate,
}: {
  node: CategoryTreeNode;
  open: boolean;
  onToggle: () => void;
  onNavigate: () => void;
}) {
  const hasChildren = node.children.length > 0;
  const count = node.productCount ?? 0;

  return (
    <li className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
      <div className="flex items-center gap-3 p-2">
        <Link
          href={`/categories/${node.fullPath}`}
          onClick={onNavigate}
          className="flex min-w-0 flex-1 items-center gap-3"
        >
          <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl bg-teal-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={getCategoryImage(node)}
              alt=""
              loading="lazy"
              className="h-9 w-9 object-contain"
            />
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-slate-900">
              {node.name}
            </span>
            <span className="block text-[11px] text-slate-500">
              {count > 0
                ? `${count} product${count === 1 ? "" : "s"}`
                : hasChildren
                  ? `${node.children.length} section${node.children.length === 1 ? "" : "s"}`
                  : "Browse range"}
            </span>
          </span>
        </Link>
        {hasChildren && (
          <button
            type="button"
            onClick={onToggle}
            aria-expanded={open}
            aria-label={`${open ? "Hide" : "Show"} ${node.name} subcategories`}
            className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full transition ${
              open
                ? "bg-teal-700 text-white"
                : "bg-slate-100 text-slate-600 active:bg-teal-50"
            }`}
          >
            <Chevron open={open} />
          </button>
        )}
      </div>

      {hasChildren && (
        <div
          className={`grid transition-[grid-template-rows] duration-300 ease-out ${
            open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"
          }`}
        >
          <div className="overflow-hidden">
            <div className="flex flex-wrap gap-2 border-t border-slate-100 bg-slate-50/70 px-3 py-3">
              <Link
                href={`/categories/${node.fullPath}`}
                onClick={onNavigate}
                tabIndex={open ? 0 : -1}
                className="rounded-full bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white"
              >
                View all
              </Link>
              {node.children.map((child) => (
                <Link
                  key={child.id}
                  href={`/categories/${child.fullPath}`}
                  onClick={onNavigate}
                  tabIndex={open ? 0 : -1}
                  className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition active:border-teal-600 active:text-teal-800"
                >
                  {child.name}
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </li>
  );
}

function ShortcutTile({
  href,
  label,
  count,
  onNavigate,
  children,
}: {
  href: string;
  label: string;
  count?: number;
  onNavigate: () => void;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className="relative flex flex-col items-center gap-1 rounded-2xl bg-white/10 px-2 py-2.5 text-[11px] font-semibold text-white ring-1 ring-white/15 transition active:bg-white/20"
    >
      <span className="h-5 w-5">{children}</span>
      {label}
      {count !== undefined && count > 0 && (
        <span className="absolute right-2 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-slate-900">
          {count}
        </span>
      )}
    </Link>
  );
}

/** Slide-in site menu for screens below `lg`, where the primary navigation is hidden. */
export function MobileCategoryNav({
  tree,
  links,
}: {
  tree: CategoryTreeNode[];
  links: NavLink[];
}) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const pathname = usePathname();
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const { cartCount, wishlistCount, compareIds } = useStorefront();
  const { supportEmail, supportPhone, whatsappNumber } = useStoreSettings();

  const close = () => setOpen(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Lock page scroll and listen for Escape while the drawer is open.
  useEffect(() => {
    if (!open) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Close if the screen grows to desktop size, where this menu is hidden.
  useEffect(() => {
    if (!open) return;
    const mq = window.matchMedia("(min-width: 1024px)");
    const onChange = () => mq.matches && setOpen(false);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [open]);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const q = query.trim();
    router.push(q ? `/products?search=${encodeURIComponent(q)}` : "/products");
    setQuery("");
    setOpen(false);
  }

  const displayName =
    [user?.firstName, user?.lastName].filter(Boolean).join(" ") ||
    user?.email ||
    "";
  const initial = (displayName || "U").charAt(0).toUpperCase();
  const waDigits = toWhatsAppDigits(whatsappNumber || "");

  const drawer = (
    <div
      className={`fixed inset-0 z-[60] transition-[visibility] duration-300 lg:hidden ${
        open ? "visible" : "pointer-events-none invisible"
      }`}
    >
      {/* Backdrop */}
      <div
        onClick={close}
        className={`absolute inset-0 bg-slate-950/50 backdrop-blur-[2px] transition-opacity duration-300 ${
          open ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Panel */}
      <aside
        id="mobile-site-menu"
        role="dialog"
        aria-modal="true"
        aria-label="Site menu"
        className={`absolute inset-y-0 left-0 flex w-[88%] max-w-sm flex-col bg-slate-50 shadow-2xl transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Brand header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-teal-900 to-teal-700 px-4 pb-4 pt-[max(1rem,env(safe-area-inset-top))] text-white">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 rounded-full bg-teal-400/20 blur-2xl"
          />
          <div className="relative flex items-center justify-between">
            <Link href="/" onClick={close} aria-label="Home">
              <Logo variant="light" className="h-7" />
            </Link>
            <button
              type="button"
              onClick={close}
              aria-label="Close menu"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20 transition active:bg-white/20"
            >
              <svg {...ICON_PROPS} strokeWidth={2.2} className="h-5 w-5">
                <path d="M18 6 6 18M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Account */}
          <Link
            href={isAuthenticated ? "/dashboard" : "/login"}
            onClick={close}
            className="relative mt-4 flex items-center gap-3 rounded-2xl bg-white/10 p-3 ring-1 ring-white/15 transition active:bg-white/20"
          >
            <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-white text-base font-bold text-teal-800">
              {isAuthenticated ? (
                initial
              ) : (
                <svg {...ICON_PROPS} className="h-5 w-5">
                  <path d="M19 20a7 7 0 0 0-14 0" />
                  <circle cx="12" cy="8.5" r="3.5" />
                </svg>
              )}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">
                {isAuthenticated
                  ? displayName
                    ? `Hi, ${displayName}`
                    : "My account"
                  : "Sign in / Register"}
              </span>
              <span className="block text-[11px] text-teal-100/80">
                {isAuthenticated
                  ? "Orders, addresses & account"
                  : "Track orders and save your wishlist"}
              </span>
            </span>
            <svg {...ICON_PROPS} className="h-4 w-4 flex-shrink-0 text-teal-100">
              <path d="m9 6 6 6-6 6" />
            </svg>
          </Link>

          {/* Shortcuts */}
          <div className="relative mt-3 grid grid-cols-3 gap-2">
            <ShortcutTile href="/cart" label="Cart" count={cartCount} onNavigate={close}>
              <svg {...ICON_PROPS} className="h-5 w-5">
                <path d="M6 6h15l-1.5 8.5a2 2 0 0 1-2 1.5H8.5a2 2 0 0 1-2-1.5L5 3H2" />
                <circle cx="9" cy="20" r="1.2" />
                <circle cx="18" cy="20" r="1.2" />
              </svg>
            </ShortcutTile>
            <ShortcutTile href="/wishlist" label="Wishlist" count={wishlistCount} onNavigate={close}>
              <svg {...ICON_PROPS} className="h-5 w-5">
                <path d="M20.42 4.58a5.4 5.4 0 0 0-7.65 0l-.77.78-.77-.78a5.4 5.4 0 0 0-7.65 0C1.46 6.7 1.33 10.28 4 13l8 8 8-8c2.67-2.72 2.54-6.3.42-8.42Z" />
              </svg>
            </ShortcutTile>
            <ShortcutTile
              href={compareIds.length > 0 ? "/compare" : isAuthenticated ? "/dashboard" : "/login"}
              label={compareIds.length > 0 ? "Compare" : "Orders"}
              count={compareIds.length > 0 ? compareIds.length : undefined}
              onNavigate={close}
            >
              {compareIds.length > 0 ? (
                <svg {...ICON_PROPS} className="h-5 w-5">
                  <path d="M16 3h5v5M8 21H3v-5M21 3l-7 7M3 21l7-7" />
                </svg>
              ) : (
                <svg {...ICON_PROPS} className="h-5 w-5">
                  <path d="M21 8 12 3 3 8v8l9 5 9-5Z" />
                  <path d="m3 8 9 5 9-5M12 13v8" />
                </svg>
              )}
            </ShortcutTile>
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-4">
          <form onSubmit={handleSearch} role="search">
            <label className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2.5 shadow-sm focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-100">
              <svg {...ICON_PROPS} className="h-4 w-4 flex-shrink-0 text-slate-400">
                <circle cx="11" cy="11" r="7.5" />
                <path d="m20.5 20.5-4.2-4.2" />
              </svg>
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search cables, switches, connectors..."
                aria-label="Search products"
                tabIndex={open ? 0 : -1}
                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none"
              />
            </label>
            <SearchSuggestions
              query={query}
              onSelect={() => {
                setQuery("");
                setOpen(false);
              }}
              className="mt-2"
            />
          </form>

          <nav aria-label="Mobile navigation" className="mt-5">
            <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Menu
            </p>
            <ul className="mt-2 overflow-hidden rounded-2xl border border-slate-200/80 bg-white">
              {links.map((link) => {
                const active = isActiveLink(link.href, pathname);
                return (
                  <li key={link.href} className="border-b border-slate-100 last:border-0">
                    <Link
                      href={link.href}
                      onClick={close}
                      aria-current={active ? "page" : undefined}
                      className={`flex items-center gap-3 px-3.5 py-3 text-sm font-semibold transition ${
                        active
                          ? "bg-teal-50 text-teal-800"
                          : "text-slate-800 active:bg-slate-50"
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 items-center justify-center rounded-lg ${
                          active ? "bg-teal-700 text-white" : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        <LinkIcon href={link.href} />
                      </span>
                      <span className="flex-1">{link.label}</span>
                      <svg {...ICON_PROPS} className="h-4 w-4 text-slate-300">
                        <path d="m9 6 6 6-6 6" />
                      </svg>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {tree.length > 0 && (
            <section className="mt-6">
              <div className="flex items-center justify-between px-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Shop by Category
                </p>
                <Link
                  href="/categories"
                  onClick={close}
                  className="text-xs font-semibold text-teal-700"
                >
                  See all
                </Link>
              </div>
              <ul className="mt-2 space-y-2">
                {tree.map((node) => (
                  <CategoryAccordion
                    key={node.id}
                    node={node}
                    open={expandedId === node.id}
                    onToggle={() =>
                      setExpandedId((prev) => (prev === node.id ? null : node.id))
                    }
                    onNavigate={close}
                  />
                ))}
              </ul>
            </section>
          )}

          {/* Help */}
          <section className="mt-6 rounded-2xl bg-gradient-to-br from-teal-50 to-white p-4 ring-1 ring-teal-100">
            <p className="text-sm font-semibold text-slate-900">Need help choosing?</p>
            <p className="mt-0.5 text-xs text-slate-500">
              Talk to our team about parts, bulk orders or delivery.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {waDigits.length >= 8 ? (
                <a
                  href={`https://wa.me/${waDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-1.5 rounded-full bg-[#25D366] px-3 py-2 text-xs font-semibold text-white"
                >
                  WhatsApp
                </a>
              ) : supportPhone ? (
                <a
                  href={`tel:${supportPhone.replace(/\s/g, "")}`}
                  className="flex items-center justify-center rounded-full bg-teal-700 px-3 py-2 text-xs font-semibold text-white"
                >
                  Call us
                </a>
              ) : (
                <Link
                  href="/pages/contact"
                  onClick={close}
                  className="flex items-center justify-center rounded-full bg-teal-700 px-3 py-2 text-xs font-semibold text-white"
                >
                  Contact
                </Link>
              )}
              <a
                href={`mailto:${supportEmail}`}
                className="flex items-center justify-center rounded-full border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
              >
                Email us
              </a>
            </div>
          </section>
        </div>
      </aside>
    </div>
  );

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-expanded={open}
        aria-controls="mobile-site-menu"
        aria-label="Open menu"
        className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-50/90 text-slate-900 shadow-sm transition hover:bg-teal-50"
      >
        <svg {...ICON_PROPS} strokeWidth={2.2} className="h-5 w-5">
          <path d="M4 7h16M4 12h10M4 17h16" />
        </svg>
      </button>

      {mounted && createPortal(drawer, document.body)}
    </div>
  );
}
