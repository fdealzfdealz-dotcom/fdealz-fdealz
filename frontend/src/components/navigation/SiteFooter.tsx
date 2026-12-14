"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/brand/Logo";
import { Container } from "@/components/Container";
import { useStoreSettings } from "@/components/StoreContact";
import { toWhatsAppDigits } from "@/components/WhatsAppButton";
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

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const TRUST_ITEMS: { title: string; text: string; icon: ReactNode }[] = [
  {
    title: "Genuine parts",
    text: "Sourced from trusted brands",
    icon: (
      <Icon>
        <path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6l-8-3Z" />
        <path d="m9 12 2 2 4-4" />
      </Icon>
    ),
  },
  {
    title: "GST invoice",
    text: "On every order",
    icon: (
      <Icon>
        <path d="M7 3h10v18l-2.5-1.5L12 21l-2.5-1.5L7 21V3Z" />
        <path d="M10 8h4M10 12h4" />
      </Icon>
    ),
  },
  {
    title: "Pan-India delivery",
    text: "Fast, tracked shipping",
    icon: (
      <Icon>
        <path d="M3 7h11v9H3zM14 10h4l3 3v3h-7" />
        <circle cx="7" cy="17.5" r="1.5" />
        <circle cx="17" cy="17.5" r="1.5" />
      </Icon>
    ),
  },
  {
    title: "Secure payments",
    text: "100% protected checkout",
    icon: (
      <Icon>
        <rect x="4" y="10" width="16" height="11" rx="2" />
        <path d="M8 10V7a4 4 0 0 1 8 0v3" />
      </Icon>
    ),
  },
];

export function SiteFooter() {
  const { supportEmail, supportPhone, supportHours, whatsappNumber } =
    useStoreSettings();
  const waDigits = toWhatsAppDigits(whatsappNumber || "");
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
        {/* Trust strip */}
        <ul className="grid grid-cols-2 gap-3 border-b border-white/10 py-8 sm:gap-4 lg:grid-cols-4">
          {TRUST_ITEMS.map((item) => (
            <li
              key={item.title}
              className="flex flex-col items-start gap-2.5 rounded-2xl border border-white/10 bg-white/[0.04] p-3 backdrop-blur-sm sm:flex-row sm:items-center sm:gap-3 transition hover:border-brand-mint/40 hover:bg-white/[0.07] sm:p-4"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-mint/15 text-brand-mint ring-1 ring-brand-mint/30 sm:h-11 sm:w-11">
                {item.icon}
              </span>
              <span className="min-w-0">
                <span className="block text-[13px] font-bold text-white sm:text-sm">
                  {item.title}
                </span>
                <span className="block text-[11px] text-slate-400 sm:text-xs">
                  {item.text}
                </span>
              </span>
            </li>
          ))}
        </ul>

        {/* Help CTA */}
        <div className="relative mt-10 overflow-hidden rounded-3xl border border-brand-mint/20 bg-gradient-to-r from-brand-ocean/70 via-brand-deep/80 to-brand-ocean/60 p-6 shadow-[0_20px_60px_-25px_rgba(69,232,199,0.35)] sm:p-8">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-16 h-48 w-48 rounded-full bg-brand-mint/20 blur-2xl"
          />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-mint">
                Expert support
              </p>
              <h2 className="mt-2 text-xl font-extrabold text-white sm:text-2xl">
                Need help choosing the right part?
              </h2>
              <p className="mt-1.5 max-w-xl text-sm text-slate-300">
                Talk to our team for specs, bulk orders, and compatibility
                advice.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
              {waDigits.length >= 8 && (
                <a
                  href={`https://wa.me/${waDigits}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-[#25D366] px-3 py-2.5 text-[13px] font-bold sm:px-5 sm:text-sm text-white shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-[#20bd5a]"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4 shrink-0 max-[359px]:hidden" aria-hidden="true">
                    <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm5.3 14.1c-.2.6-1.3 1.2-1.8 1.2-.5.1-1 .1-3.3-.8-2.8-1.1-4.5-4-4.7-4.2-.1-.2-1.1-1.5-1.1-2.9s.7-2.1 1-2.4c.3-.3.6-.3.8-.3h.6c.2 0 .4 0 .6.5l.9 2.1c.1.2.1.4 0 .5l-.3.5-.4.5c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.6-.1l2 1c.3.1.5.2.5.3.1.2.1.7-.1 1.3Z" />
                  </svg>
                  WhatsApp us
                </a>
              )}
              {telHref && (
                <a
                  href={telHref}
                  className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full bg-brand-mint px-3 py-2.5 text-[13px] font-bold sm:px-5 sm:text-sm text-brand-ink shadow-lg shadow-black/20 transition hover:-translate-y-0.5 hover:bg-white"
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
                    <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2Z" />
                  </svg>
                  Call now
                </a>
              )}
              <a
                href={`mailto:${supportEmail}`}
                className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full px-3 py-2.5 text-[13px] font-bold sm:px-5 sm:text-sm shadow-lg shadow-black/20 transition hover:-translate-y-0.5 ${
                  telHref
                    ? "border border-white/25 bg-white/5 text-white hover:border-brand-mint hover:text-brand-mint"
                    : "bg-brand-mint text-brand-ink hover:bg-white"
                }`}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4" aria-hidden="true">
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-10 6L2 7" />
                </svg>
                Email us
              </a>
              <Link
                href="/pages/contact"
                className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/25 bg-white/5 px-3 py-2.5 text-[13px] font-bold sm:px-5 sm:text-sm text-white transition hover:-translate-y-0.5 hover:border-brand-mint hover:text-brand-mint"
              >
                Contact us
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>
        </div>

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
