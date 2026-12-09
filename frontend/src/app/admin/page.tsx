"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";
import { env } from "@/utils";

interface DashboardMetrics {
  totalRevenue: string;
  averageOrderValue: string;
  dailySales: { amount: string; orders: number };
  monthlySales: { amount: string; orders: number };
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  customers: number;
  bestSellingProducts: Array<{
    productId: string | null;
    productName: string;
    sku: string;
    unitsSold: number;
    revenue: string;
  }>;
  bestSellingCategories: Array<{
    id: string;
    name: string;
    unitsSold: number;
    revenue: string;
  }>;
  topBrands: Array<{
    id: string;
    name: string;
    unitsSold: number;
    revenue: string;
  }>;
  lowStock: Array<{
    id: string;
    sku: string;
    productName: string;
    variantName: string;
    availableStock: number;
    reorderLevel: number;
  }>;
}

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (startDate) qs.set("startDate", startDate);
      if (endDate) qs.set("endDate", endDate);
      const res = await apiRequest<ApiResponse<DashboardMetrics>>(
        `/admin/dashboard/metrics${qs.toString() ? `?${qs.toString()}` : ""}`
      );
      setMetrics(res.data ?? null);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load metrics"
      );
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  return (
    <AdminShell title="Dashboard & Analytics">
      <div className="space-y-6">
        {/* Quick Admin Shortcuts */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-gradient-to-r from-slate-900 to-teal-900 p-5 text-white shadow-sm">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-teal-300">
              Store Operations
            </p>
            <h2 className="mt-0.5 text-base font-bold">
              Manage catalog, orders, and storefront content
            </h2>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            <Link
              href="/admin/products"
              className="rounded-lg bg-teal-600 px-3.5 py-2 text-white transition hover:bg-teal-500"
            >
              + Products
            </Link>
            <Link
              href="/admin/categories"
              className="rounded-lg bg-white/10 px-3.5 py-2 text-white transition hover:bg-white/20"
            >
              Categories
            </Link>
            <Link
              href="/admin/orders"
              className="rounded-lg bg-white/10 px-3.5 py-2 text-white transition hover:bg-white/20"
            >
              Orders
            </Link>
            <Link
              href="/admin/inventory"
              className="rounded-lg bg-white/10 px-3.5 py-2 text-white transition hover:bg-white/20"
            >
              Inventory
            </Link>
            <Link
              href="/admin/marketing"
              className="rounded-lg bg-white/10 px-3.5 py-2 text-white transition hover:bg-white/20"
            >
              Banners &amp; CMS
            </Link>
          </div>
        </div>

        {/* Date Filters & Export */}
        <div className="flex flex-wrap items-end justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-end gap-3 text-xs">
            <div>
              <label className="block font-medium text-slate-600">
                Start Date
              </label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="mt-1 rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-600">
                End Date
              </label>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="mt-1 rounded border border-slate-300 px-2.5 py-1.5"
              />
            </div>
            <button
              type="button"
              onClick={() => {
                setStartDate("");
                setEndDate("");
              }}
              className="rounded border border-slate-300 px-3 py-1.5 font-medium text-slate-700 hover:bg-slate-50"
            >
              Reset
            </button>
          </div>

          <div className="flex gap-2">
            <a
              href={`${env.apiBaseUrl}/admin/dashboard/export?format=csv`}
              target="_blank"
              rel="noreferrer"
              className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Export CSV
            </a>
          </div>
        </div>

        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading || !metrics ? (
          <p className="text-sm text-slate-500">Loading real-time metrics...</p>
        ) : (
          <>
            {/* KPI Cards */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 border-t-4 border-t-teal-700 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Total Revenue
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  ₹{metrics.totalRevenue}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 border-t-4 border-t-teal-600 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Daily Sales
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  ₹{metrics.dailySales.amount}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {metrics.dailySales.orders} order(s)
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 border-t-4 border-t-slate-800 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Monthly Sales
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  ₹{metrics.monthlySales.amount}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {metrics.monthlySales.orders} order(s)
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 border-t-4 border-t-slate-700 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Average Order Value
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  ₹{metrics.averageOrderValue}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Total Orders
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {metrics.totalOrders}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Pending Orders
                </p>
                <p className="mt-2 text-2xl font-bold text-amber-700">
                  {metrics.pendingOrders}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Delivered Orders
                </p>
                <p className="mt-2 text-2xl font-bold text-teal-700">
                  {metrics.deliveredOrders}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Customers
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {metrics.customers}
                </p>
              </div>
            </div>

            {/* Tables */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-slate-900">
                  Best-Selling Products
                </h2>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2">Product</th>
                        <th className="py-2">Units</th>
                        <th className="py-2">Revenue</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {metrics.bestSellingProducts.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="py-3 text-slate-400">
                            No sales recorded yet.
                          </td>
                        </tr>
                      ) : (
                        metrics.bestSellingProducts.map((p) => (
                          <tr key={p.sku}>
                            <td className="py-2 font-medium">{p.productName}</td>
                            <td className="py-2">{p.unitsSold}</td>
                            <td className="py-2 font-mono">₹{p.revenue}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-slate-900">
                  Low Stock Alerts ({metrics.lowStock.length})
                </h2>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2">SKU</th>
                        <th className="py-2">Product</th>
                        <th className="py-2">Available</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {metrics.lowStock.length === 0 ? (
                        <tr>
                          <td colSpan={3} className="py-3 text-slate-400">
                            All SKUs sufficiently stocked.
                          </td>
                        </tr>
                      ) : (
                        metrics.lowStock.map((item) => (
                          <tr key={item.id}>
                            <td className="py-2 font-mono">{item.sku}</td>
                            <td className="py-2">{item.productName}</td>
                            <td className="py-2 font-bold text-red-600">
                              {item.availableStock}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-slate-900">
                  Best-Selling Categories
                </h2>
                <ul className="mt-3 space-y-2 text-xs">
                  {metrics.bestSellingCategories.length === 0 ? (
                    <li className="text-slate-400">No category sales yet.</li>
                  ) : (
                    metrics.bestSellingCategories.map((c) => (
                      <li key={c.id} className="flex justify-between">
                        <span>{c.name}</span>
                        <span className="font-mono">
                          {c.unitsSold} units · ₹{c.revenue}
                        </span>
                      </li>
                    ))
                  )}
                </ul>
              </div>

              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="text-sm font-semibold text-slate-900">
                  Top Brands
                </h2>
                <ul className="mt-3 space-y-2 text-xs">
                  {metrics.topBrands.length === 0 ? (
                    <li className="text-slate-400">No brand sales yet.</li>
                  ) : (
                    metrics.topBrands.map((b) => (
                      <li key={b.id} className="flex justify-between">
                        <span>{b.name}</span>
                        <span className="font-mono">₹{b.revenue}</span>
                      </li>
                    ))
                  )}
                </ul>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
