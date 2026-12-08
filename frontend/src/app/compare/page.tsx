"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Container } from "@/components";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { productService } from "@/services";
import { useStorefront } from "@/store";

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
      .finally(() => setLoading(false));
  }, [compareIds]);

  const allSpecLabels = Array.from(
    new Set(items.flatMap((p) => p.specifications.map((s) => s.label)))
  );

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <Container className="max-w-7xl py-10">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold text-slate-900">
            Product Comparison ({items.length})
          </h1>
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCompare}
              className="rounded border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Clear All
            </button>
          )}
        </div>

        {loading ? (
          <p className="mt-6 text-sm text-slate-500">Loading comparison...</p>
        ) : items.length === 0 ? (
          <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
            <p className="text-sm text-slate-600">
              Select up to 4 products using &quot;+ Compare&quot; to compare them side by side.
            </p>
            <Link
              href="/products"
              className="mt-4 inline-block rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white"
            >
              Browse Products
            </Link>
          </div>
        ) : (
          <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200">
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
                        className="font-semibold text-slate-900 hover:text-blue-600"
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
                    <td key={p.id} className="p-4 font-mono font-bold">
                      ₹{p.basePrice}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="p-4 font-medium text-slate-600">Availability</td>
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
                    <td className="p-4 font-medium text-slate-600">{label}</td>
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
      <SiteFooter />
    </div>
  );
}
