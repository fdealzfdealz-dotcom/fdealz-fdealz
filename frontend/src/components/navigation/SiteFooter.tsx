import Link from "next/link";
import { Container } from "@/components/Container";
import { env } from "@/utils";

export function SiteFooter() {
  return (
    <footer className="border-t border-slate-200 bg-slate-900 text-slate-300">
      <Container className="max-w-7xl py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <Link
              href="/"
              className="inline-flex rounded-lg bg-white px-2.5 py-1.5"
              aria-label={env.appName}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/fdealz-logo.png"
                alt={env.appName}
                className="h-7 w-auto object-contain"
              />
            </Link>
            <p className="mt-3 text-xs leading-relaxed text-slate-400">
              Precision electrical components, industrial cabling, and audio
              electronics engineered for reliability.
            </p>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Shop
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/categories" className="hover:text-white">
                  All Categories
                </Link>
              </li>
              <li>
                <Link href="/products" className="hover:text-white">
                  All Products
                </Link>
              </li>
              <li>
                <Link href="/wishlist" className="hover:text-white">
                  Wishlist
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-white">
                  Shopping Cart
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Account
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/login" className="hover:text-white">
                  Customer Sign In
                </Link>
              </li>
              <li>
                <Link href="/register" className="hover:text-white">
                  Create Account
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="hover:text-white">
                  My Profile
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Policies &amp; Info
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/pages/about" className="hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/pages/contact" className="hover:text-white">
                  Contact Us
                </Link>
              </li>
              <li>
                <Link href="/pages/shipping-policy" className="hover:text-white">
                  Shipping Policy
                </Link>
              </li>
              <li>
                <Link href="/pages/return-policy" className="hover:text-white">
                  Return Policy
                </Link>
              </li>
              <li>
                <Link href="/pages/privacy" className="hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link href="/pages/terms" className="hover:text-white">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link href="/pages/faq" className="hover:text-white">
                  FAQ
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-white">
              Administration
            </h4>
            <ul className="mt-3 space-y-2 text-xs">
              <li>
                <Link href="/admin/login" className="hover:text-white">
                  Admin Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>
        <div className="mt-10 border-t border-slate-800 pt-6 text-xs text-slate-500">
          © {new Date().getFullYear()} {env.appName}. All rights reserved.
        </div>
      </Container>
    </footer>
  );
}
