"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Container } from "@/components/Container";
import { useAuth } from "@/hooks";
import { brandService, categoryService } from "@/services";
import { useStorefront } from "@/store";
import type { Brand, CategoryTreeNode } from "@/types";
import { env } from "@/utils";
import { DesktopMegaMenu } from "./DesktopMegaMenu";
import { MobileCategoryNav } from "./MobileCategoryNav";

export function SiteHeader() {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const { cartCount, wishlistCount, compareIds } = useStorefront();

  const [tree, setTree] = useState<CategoryTreeNode[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [brandsOpen, setBrandsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    categoryService
      .getCustomerTree()
      .then((res) => setTree(res.data ?? []))
      .catch(() => setTree([]));

    brandService
      .listPublic(10)
      .then((res) => setBrands(res.data?.items ?? []))
      .catch(() => setBrands([]));
  }, []);

  function handleSearch(e: FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    router.push(q ? `/products?search=${encodeURIComponent(q)}` : "/products");
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
      <Container className="max-w-7xl py-3">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900"
              aria-label={env.appName}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/fdealz-logo.png"
                alt={env.appName}
                className="h-9 w-auto object-contain"
              />
            </Link>
            <MobileCategoryNav tree={tree} />
          </div>

          <form
            onSubmit={handleSearch}
            className="order-3 flex w-full max-w-md flex-1 md:order-2"
          >
            <input
              type="search"
              placeholder="Search cables, speakers, switchgear, SKU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-l-lg border border-slate-300 px-3.5 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-r-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              Search
            </button>
          </form>

          <div className="order-2 flex items-center gap-4 text-xs font-medium text-slate-700 md:order-3">
            <Link
              href={isAuthenticated ? "/dashboard" : "/login"}
              className="hover:text-blue-600"
            >
              {isAuthenticated ? "Account" : "Sign In"}
            </Link>
            <Link href="/wishlist" className="hover:text-blue-600">
              Wishlist ({wishlistCount})
            </Link>
            {compareIds.length > 0 && (
              <Link href="/compare" className="hover:text-blue-600">
                Compare ({compareIds.length})
              </Link>
            )}
            <Link
              href="/cart"
              className="rounded-md bg-blue-600 px-3 py-1.5 text-white hover:bg-blue-700"
            >
              Cart ({cartCount})
            </Link>
          </div>
        </div>

        <div className="mt-2 hidden items-center justify-between border-t border-slate-100 pt-2 md:flex">
          <DesktopMegaMenu tree={tree} />

          <div
            className="relative"
            onMouseEnter={() => setBrandsOpen(true)}
            onMouseLeave={() => setBrandsOpen(false)}
          >
            <button
              type="button"
              className="py-1.5 text-sm font-medium text-slate-700 hover:text-slate-950"
            >
              Brands ▾
            </button>
            {brandsOpen && brands.length > 0 && (
              <div className="absolute right-0 top-full z-40 w-56 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
                <ul className="space-y-1 text-sm">
                  {brands.map((brand) => (
                    <li key={brand.id}>
                      <Link
                        href={`/products?brandSlug=${encodeURIComponent(brand.slug)}`}
                        className="block rounded px-2 py-1 text-slate-700 hover:bg-slate-50 hover:text-blue-600"
                      >
                        {brand.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      </Container>
    </header>
  );
}
