"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Container } from "@/components";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { PageHero } from "@/components/ui/PageHero";
import { PanelSkeleton } from "@/components/ui/Skeletons";
import { productService } from "@/services";
import { useStorefront } from "@/store";
import { formatINR } from "@/utils";

type ComparedProduct = NonNullable<
  Awaited<ReturnType<typeof productService.compare>>["data"]
>[number];

export default function ComparePage() {
  const { compareIds, toggleCompare, clearCompare } = useStorefront();
  const [items, setItems] = useState<ComparedProduct[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (compareIds.length === 0) {
      setItems([]);
      return;
    }
    setLoading(true);
    productService
      .compare(compareIds)
      .then((res) => setItems(res.data ?? []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, [compareIds]);

  const allSpecLabels = Array.from(
    new Set(items.flatMap((p) => p.specifications.map((s) => s.label)))
  );

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main>
        <PageHero
          title="Compare Products"
          description="See price, stock, warranty and specifications side by side."
          crumbs={[{ label: "Compare" }]}
          actions={
            items.length > 0 ? (
              <button
                type="button"
                onClick={clearCompare}
                className="rounded-full border border-slate-300 bg-white px-5 py-2 text-sm font-semibold text-slate-700 transition hover:border-red-300 hover:text-red-600"
              >
                Clear All
              </button>
            ) : undefined
          }
        />
        <Container className="max-w-7xl py-8">
          {loading ? (
            <PanelSkeleton />
          ) : items.length === 0 ? (
            <EmptyState
              title="Nothing to compare yet"
              description="Choose “+ Compare” on up to 4 products to see them side by side."
              actionLabel="Browse Products"
              actionHref="/products"
            />
          ) : (
            <div className="card overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50">
                    <th className="w-44 p-4 text-xs font-semibold uppercase text-slate-500">
                      Feature
                    </th>
                    {items.map((p) => (
                      <th key={p.id} className="p-4 align-top">
                        <Link
                          href={`/products/${p.slug}`}
                          className="font-semibold text-slate-900 hover:text-teal-700"
                        >
                          {p.name}
                        </Link>
                        <button
                          type="button"
                          onClick={() => toggleCompare(p.id)}
                          className="mt-1 block text-xs font-normal text-red-600 hover:underline"
                        >
                          Remove
                        </button>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="p-4 font-medium text-slate-600">Brand</td>
                    {items.map((p) => (
                      <td key={p.id} className="p-4">
                        {p.brand?.name ?? "—"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-slate-600">Price</td>
                    {items.map((p) => (
                      <td key={p.id} className="p-4 font-bold text-slate-900">
                        {formatINR(p.basePrice)}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-slate-600">
                      Availability
                    </td>
                    {items.map((p) => (
                      <td key={p.id} className="p-4">
                        {p.availability.inStock
                          ? `In Stock (${p.availability.totalStock})`
                          : "Out of Stock"}
                      </td>
                    ))}
                  </tr>
                  <tr>
                    <td className="p-4 font-medium text-slate-600">Warranty</td>
                    {items.map((p) => (
                      <td key={p.id} className="p-4">
                        {p.warranty
                          ? `${p.warranty.durationMonths} months (${p.warranty.warrantyType})`
                          : "—"}
                      </td>
                    ))}
                  </tr>
                  {allSpecLabels.map((label) => (
                    <tr key={label}>
                      <td className="p-4 font-medium text-slate-600">
                        {label}
                      </td>
                      {items.map((p) => {
                        const spec = p.specifications.find(
                          (s) => s.label === label
                        );
                        return (
                          <td key={p.id} className="p-4">
                            {spec
                              ? `${spec.value}${spec.unit ? ` ${spec.unit}` : ""}`
                              : "—"}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
