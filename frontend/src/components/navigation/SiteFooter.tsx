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

// Matches checkout: Razorpay (UPI, cards, netbanking) and Cash on Delivery.
const PAYMENT_METHODS = ["UPI", "Cards", "Net Banking", "Cash on Delivery"];

export function SiteFooter() {
  const { supportEmail, supportPhone, supportHours } = useStoreSettings();
  const telHref = supportPhone
    ? `tel:${supportPhone.replace(/[^+\d]/g, "")}`
    : "";

  return (
    <footer className="relative overflow-hidden bg-gradient-to-b from-brand-deep via-brand-ink to-[#020f14] text-slate-300">
      <div
        aria-hidden="true"
        className="h-[3px] w-full bg-gradient-to-r from-brand-ocean via-brand-mint to-brand-ocean"
      />
      {/* Ambient glows and a faint dot grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-24 h-80 w-80 rounded-full bg-brand-mint/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-teal-500/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.07] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:linear-gradient(to_bottom,black,transparent_70%)]"
      />

      <Container className="relative max-w-7xl">
        {/* Main grid */}
        <div className="grid gap-10 py-12 sm:grid-cols-2 lg:grid-cols-12">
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

            <ul className="mt-6 space-y-3 text-sm">
              <li>
                <a
                  href={`mailto:${supportEmail}`}
                  className="group flex items-center gap-3 text-white transition hover:text-brand-mint"
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-brand-mint ring-1 ring-white/10 transition group-hover:bg-brand-mint group-hover:text-brand-ink">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
                      <rect width="20" height="16" x="2" y="4" rx="2" />
                      <path d="m22 7-10 6L2 7" />
                    </svg>
                  </span>
                  <span className="min-w-0 [overflow-wrap:anywhere]">
                    {supportEmail}
                  </span>
                </a>
              </li>
              {telHref && (
                <li>
                  <a
                    href={telHref}
                    className="group flex items-center gap-3 text-white transition hover:text-brand-mint"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-brand-mint ring-1 ring-white/10 transition group-hover:bg-brand-mint group-hover:text-brand-ink">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
                        <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z" />
                      </svg>
                    </span>
                    {supportPhone}
                  </a>
                </li>
              )}
              {supportHours && (
                <li className="flex items-center gap-3 text-slate-400">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/5 text-brand-mint ring-1 ring-white/10">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
                      <circle cx="12" cy="12" r="9" />
                      <path d="M12 7v5l3 2" />
                    </svg>
                  </span>
                  {supportHours}
                </li>
              )}
            </ul>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:col-span-2 sm:grid-cols-3 lg:col-span-7">
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.heading}>
                <h2 className="relative pb-3 text-xs font-bold uppercase tracking-[0.18em] text-white after:absolute after:bottom-0 after:left-0 after:h-0.5 after:w-8 after:rounded-full after:bg-brand-mint">
                  {column.heading}
                </h2>
                <ul className="mt-4 space-y-2.5 text-sm">
                  {column.links.map((link) => (
                    <li key={link.href}>
                      <Link
                        href={link.href}
                        className="group inline-flex items-center text-slate-300 transition hover:text-brand-mint"
                      >
                        <span
                          aria-hidden="true"
                          className="h-px w-0 bg-brand-mint transition-all duration-300 group-hover:mr-1.5 group-hover:w-3"
                        />
                        <span className="transition-transform duration-300 group-hover:translate-x-0.5">
                          {link.label}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        {/* Payments */}
        <div className="flex flex-col gap-3 border-t border-white/10 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-400">
            We accept
          </p>
          <ul className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((method) => (
              <li
                key={method}
                className="rounded-lg border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs font-bold tracking-wide text-white"
              >
                {method}
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col gap-3 border-t border-white/10 py-6 text-xs text-slate-400 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {env.appName}. All rights reserved.
            <span className="ml-1 text-slate-500">Made in India</span>
          </p>
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {LEGAL_LINKS.map((link) => (
              <li key={link.href}>
                <Link href={link.href} className="transition hover:text-brand-mint">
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
