"use client";

import Link from "next/link";
import { Logo } from "@/components/brand/Logo";
import { Container } from "@/components/Container";
import { useStoreSettings } from "@/components/StoreContact";
import { env } from "@/utils";

const FOOTER_COLUMNS = [
  {
    heading: "Shop",
    links: [
      { label: "All Categories", href: "/categories" },
      { label: "All Products", href: "/products" },
      { label: "New Arrivals", href: "/products?sort=newest" },
      { label: "Wishlist", href: "/wishlist" },
      { label: "Shopping Cart", href: "/cart" },
    ],
  },
  {
    heading: "Account",
    links: [
      { label: "Sign In", href: "/login" },
      { label: "Create Account", href: "/register" },
      { label: "My Account & Orders", href: "/dashboard" },
    ],
  },
  {
    heading: "Help & Info",
    links: [
      { label: "About Us", href: "/pages/about" },
      { label: "Contact Us", href: "/pages/contact" },
      { label: "Shipping Policy", href: "/pages/shipping-policy" },
      { label: "Return Policy", href: "/pages/return-policy" },
      { label: "FAQ", href: "/pages/faq" },
    ],
  },
];

const LEGAL_LINKS = [
  { label: "Privacy Policy", href: "/pages/privacy" },
  { label: "Terms & Conditions", href: "/pages/terms" },
  { label: "Admin Portal", href: "/admin/login" },
];

export function SiteFooter() {
  const { supportEmail, supportPhone, supportHours } = useStoreSettings();
  return (
    <footer className="relative overflow-hidden bg-brand-ink text-slate-300">
      <div
        aria-hidden="true"
        className="h-[3px] w-full bg-gradient-to-r from-brand-ocean via-brand-mint to-brand-ocean"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-20 h-72 w-72 rounded-full bg-teal-500/10 blur-3xl"
      />
      <Container className="relative max-w-7xl py-12">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="sm:col-span-2 lg:col-span-5">
            <Link
              href="/"
              className="inline-flex"
              aria-label={`${env.appName} home`}
            >
              <Logo variant="light" className="h-11" />
            </Link>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
              Precision electrical components, industrial cabling, and audio
              electronics, delivered across India with a GST invoice.
            </p>
            <a
              href={`mailto:${supportEmail}`}
              className="mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-sm font-medium text-white transition hover:border-brand-mint/60 hover:bg-white/10"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-4 w-4 text-brand-mint"
                aria-hidden="true"
              >
                <rect width="20" height="16" x="2" y="4" rx="2" />
                <path d="m22 7-10 6L2 7" />
              </svg>
              {supportEmail}
            </a>
            {supportPhone && (
              <a
                href={`tel:${supportPhone.replace(/[^+\d]/g, "")}`}
                className="mt-3 block text-sm font-medium text-white transition hover:text-brand-mint"
              >
                {supportPhone}
              </a>
            )}
            <p className="mt-2 text-xs text-slate-400">
              {supportHours}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:col-span-2 sm:grid-cols-3 lg:col-span-7">
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.heading}>
                <h2 className="text-xs font-bold uppercase tracking-wider text-white">
                  {column.heading}
                </h2>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="transition hover:text-brand-mint"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-10 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-white/10 pt-6 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {env.appName}. All rights reserved.
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {LEGAL_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition hover:text-white">
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </footer>
  );
}
