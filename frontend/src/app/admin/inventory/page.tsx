"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Container } from "@/components";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

interface InventoryRow {
  id: string;
  variantId: string;
  quantityOnHand: number;
  quantityReserved: number;
  availableStock: number;
  reorderLevel: number;
  isLowStock: boolean;
  variant: {
    sku: string;
    name: string;
    product: { name: string };
  };
}

interface InventoryReport {
  totalSkus: number;
  totalOnHand: number;
  totalReserved: number;
  totalAvailable: number;
  lowStockCount: number;
  outOfStockCount: number;
}

export default function AdminInventoryPage() {
  const [items, setItems] = useState<InventoryRow[]>([]);
  const [report, setReport] = useState<InventoryReport | null>(null);
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set("search", search);
      if (lowStockOnly) qs.set("lowStockOnly", "true");

      const [invRes, repRes] = await Promise.all([
        apiRequest<ApiResponse<{ items: InventoryRow[] }>>(
          `/admin/inventory?${qs.toString()}`
        ),
        apiRequest<ApiResponse<InventoryReport>>("/admin/inventory/reports"),
      ]);
      setItems(invRes.data?.items ?? []);
      setReport(repRes.data ?? null);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load inventory"
      );
    } finally {
      setLoading(false);
    }
  }, [search, lowStockOnly]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function handleQuickRestock(variantId: string) {
    setError(null);
    try {
      await apiRequest("/admin/inventory/adjust", {
        method: "POST",
        body: JSON.stringify({
          variantId,
          type: "RESTOCK",
          quantityDelta: 10,
          notes: "Quick restock (+10)",
        }),
      });
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Restock failed");
    }
  }

  async function handleReleaseExpired() {
    setError(null);
    try {
      await apiRequest("/admin/inventory/release-expired", { method: "POST" });
      await loadData();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Release expired failed"
      );
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <Container className="max-w-6xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <Link href="/admin" className="text-xs text-slate-500 hover:underline">
              ← Back to Admin Portal
            </Link>
            <h1 className="mt-1 text-xl font-bold text-slate-900">
              Inventory Management
            </h1>
          </div>
          <button
            type="button"
            onClick={handleReleaseExpired}
            className="rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Release Expired Checkouts
          </button>
        </div>

        {report && (
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <p className="text-xs text-slate-500">Total SKUs</p>
              <p className="mt-1 text-xl font-bold">{report.totalSkus}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <p className="text-xs text-slate-500">Available Units</p>
              <p className="mt-1 text-xl font-bold text-emerald-700">
                {report.totalAvailable}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <p className="text-xs text-slate-500">Reserved Units</p>
              <p className="mt-1 text-xl font-bold text-amber-700">
                {report.totalReserved}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <p className="text-xs text-slate-500">Low-Stock Alerts</p>
              <p className="mt-1 text-xl font-bold text-red-600">
                {report.lowStockCount}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <input
            type="search"
            placeholder="Search by SKU or product name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-[220px] flex-1 rounded border border-slate-300 px-3 py-2 text-sm"
          />
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={lowStockOnly}
              onChange={(e) => setLowStockOnly(e.target.checked)}
            />
            Low-stock only
          </label>
        </div>

        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
              <tr>
                <th className="p-3">SKU</th>
                <th className="p-3">Product / Variant</th>
                <th className="p-3">On Hand</th>
                <th className="p-3">Reserved</th>
                <th className="p-3">Available</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="p-4 text-slate-500">
                    Loading inventory...
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-4 text-slate-500">
                    No inventory records found.
                  </td>
                </tr>
              ) : (
                items.map((row) => (
                  <tr key={row.id}>
                    <td className="p-3 font-mono text-xs">{row.variant.sku}</td>
                    <td className="p-3">
                      {row.variant.product.name} ({row.variant.name})
                    </td>
                    <td className="p-3 font-mono">{row.quantityOnHand}</td>
                    <td className="p-3 font-mono text-amber-700">
                      {row.quantityReserved}
                    </td>
                    <td className="p-3 font-mono font-bold">
                      {row.availableStock}
                      {row.isLowStock && (
                        <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-[10px] text-red-600">
                          LOW
                        </span>
                      )}
                    </td>
                    <td className="p-3">
                      <button
                        type="button"
                        onClick={() => handleQuickRestock(row.variantId)}
                        className="rounded border border-slate-300 px-2.5 py-1 text-xs hover:bg-slate-50"
                      >
                        +10 Restock
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Container>
    </main>
  );
}
