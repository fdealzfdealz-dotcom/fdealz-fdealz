"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

interface DashboardMetrics {
  totalRevenue: string;
  averageOrderValue: string;
  paidOrders?: number;
  dailySales: { amount: string; orders: number };
  monthlySales: { amount: string; orders: number };
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  catalog?: {
    categories: { total: number; active: number };
    products: { total: number; active: number; draft: number };
    reviews: { total: number; pending: number; averageRating: string };
    brands: { total: number; active: number };
  };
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

const inrFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "1067.9" -> "₹1,067.90" */
function formatINR(value: string | number): string {
  return `₹${inrFormatter.format(Number(value) || 0)}`;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<ApiResponse<DashboardMetrics>>(
        "/admin/dashboard/metrics"
      );
      setMetrics(res.data ?? null);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load metrics"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  return (
    <AdminShell title="Dashboard & Analytics">
      <div className="space-y-6">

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
              <Link
                href="/admin/payments"
                className="block rounded-2xl border border-slate-200 border-t-4 border-t-teal-700 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Total Revenue
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  {formatINR(metrics.totalRevenue)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  All time · {plural(metrics.paidOrders ?? 0, "paid order")}
                </p>
              </Link>
              <Link
                href="/admin/orders"
                className="block rounded-2xl border border-slate-200 border-t-4 border-t-teal-600 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Daily Sales
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  {formatINR(metrics.dailySales.amount)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Today ({new Date().toLocaleDateString("en-IN", { day: "numeric", month: "short" })}) ·{" "}
                  {plural(metrics.dailySales.orders, "paid order")}
                </p>
              </Link>
              <Link
                href="/admin/orders"
                className="block rounded-2xl border border-slate-200 border-t-4 border-t-slate-800 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Monthly Sales
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  {formatINR(metrics.monthlySales.amount)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {new Date().toLocaleDateString("en-IN", { month: "long", year: "numeric" })} ·{" "}
                  {plural(metrics.monthlySales.orders, "paid order")}
                </p>
              </Link>
              <Link
                href="/admin/orders"
                className="block rounded-2xl border border-slate-200 border-t-4 border-t-slate-700 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Average Order Value
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  {formatINR(metrics.averageOrderValue)}
                </p>
                <p className="mt-1 text-xs text-slate-500">Per paid order</p>
              </Link>
              <Link
                href="/admin/orders"
                className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Total Orders
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {metrics.totalOrders}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Revenue counts paid orders only
                </p>
              </Link>
              <Link
                href="/admin/orders?status=PENDING"
                className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Pending Orders
                </p>
                <p className="mt-2 text-2xl font-bold text-amber-700">
                  {metrics.pendingOrders}
                </p>
              </Link>
              <Link
                href="/admin/orders?status=DELIVERED"
                className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Delivered Orders
                </p>
                <p className="mt-2 text-2xl font-bold text-teal-700">
                  {metrics.deliveredOrders}
                </p>
              </Link>
              <Link
                href="/admin/customers"
                className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Customers
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {metrics.customers}
                </p>
              </Link>
            </div>

            {/* Catalog: categories, products, reviews, brands */}
            {metrics.catalog && (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                href="/admin/categories"
                className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Categories
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {metrics.catalog.categories.total}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {metrics.catalog.categories.active} active
                </p>
              </Link>
              <Link
                href="/admin/products"
                className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Total Products
                </p>
                <p className="mt-2 text-2xl font-bold text-teal-700">
                  {metrics.catalog.products.total}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {metrics.catalog.products.active} live · {metrics.catalog.products.draft} draft
                </p>
              </Link>
              <Link
                href="/admin/reviews"
                className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Reviews
                </p>
                <p className="mt-2 text-2xl font-bold text-amber-700">
                  {metrics.catalog.reviews.total}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {Number(metrics.catalog.reviews.averageRating) > 0
                    ? `★ ${metrics.catalog.reviews.averageRating} avg · `
                    : ""}
                  {metrics.catalog.reviews.pending} waiting for approval
                </p>
              </Link>
              <Link
                href="/admin/brands"
                className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Brands
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {metrics.catalog.brands.total}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {metrics.catalog.brands.active} active
                </p>
              </Link>
              </div>
            )}

            {/* Analytics Graphs & Pie Charts */}
            {(() => {
              const dailyVal = Number(metrics.dailySales.amount) || 0;
              const monthlyVal = Number(metrics.monthlySales.amount) || 0;
              const totalVal = Number(metrics.totalRevenue) || 0;
              const aovVal = Number(metrics.averageOrderValue) || 0;
              const maxRevenueBar = Math.max(dailyVal, monthlyVal, totalVal, aovVal, 1);

              const revenueBars = [
                { label: "Daily", value: dailyVal, color: "#14b8a6" },
                { label: "Monthly", value: monthlyVal, color: "#0d9488" },
                { label: "Total", value: totalVal, color: "#0f766e" },
                { label: "Avg Order", value: aovVal, color: "#1e293b" },
              ];

              const delivered = metrics.deliveredOrders;
              const pending = metrics.pendingOrders;
              const otherOrders = Math.max(0, metrics.totalOrders - delivered - pending);
              const totalOrdersForPie = delivered + pending + otherOrders;
              const radius = 52;
              const circumference = 2 * Math.PI * radius;

              const orderSlices =
                totalOrdersForPie > 0
                  ? [
                      { label: "Delivered", count: delivered, color: "#0f766e" },
                      { label: "Pending", count: pending, color: "#d97706" },
                      { label: "Processing", count: otherOrders, color: "#64748b" },
                    ]
                  : [
                      { label: "Delivered", count: 0, color: "#0f766e" },
                      { label: "Pending", count: 0, color: "#d97706" },
                      { label: "Processing", count: 0, color: "#64748b" },
                    ];

              let cumulativeOffset = 0;

              const categoryItems = metrics.bestSellingCategories.slice(0, 4);
              const categoryTotal = categoryItems.reduce(
                (acc, c) => acc + (Number(c.revenue) || c.unitsSold || 0),
                0
              );
              const catPalette = ["#0f766e", "#14b8a6", "#0f172a", "#d97706"];

              return (
                <div className="grid gap-6 lg:grid-cols-3">
                  {/* 1. Revenue Comparison Bar Graph */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                          Revenue Graph
                        </p>
                        <h2 className="mt-0.5 text-sm font-bold text-slate-900">
                          Sales Performance (₹)
                        </h2>
                      </div>
                      <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                        Live
                      </span>
                    </div>

                    <div className="mt-5 flex h-44 items-end justify-around gap-3 border-b border-slate-200 px-2 pb-2">
                      {revenueBars.map((bar) => {
                        const pct =
                          totalVal === 0 && monthlyVal === 0 && dailyVal === 0
                            ? 10
                            : Math.max(12, Math.round((bar.value / maxRevenueBar) * 100));
                        return (
                          <div
                            key={bar.label}
                            className="flex h-full flex-1 flex-col items-center justify-end gap-1.5"
                          >
                            <span className="font-mono text-[10px] font-semibold text-slate-600">
                              ₹{Math.round(bar.value).toLocaleString("en-IN")}
                            </span>
                            <div
                              className="w-full max-w-[40px] rounded-t-lg transition-all duration-500"
                              style={{
                                height: `${pct}%`,
                                backgroundColor: bar.color,
                                opacity: bar.value === 0 ? 0.35 : 1,
                              }}
                              title={`${bar.label}: ${formatINR(bar.value)}`}
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-2 flex justify-around px-2 text-[11px] font-semibold text-slate-600">
                      {revenueBars.map((bar) => (
                        <span key={bar.label}>{bar.label}</span>
                      ))}
                    </div>
                  </div>

                  {/* 2. Order Status Donut / Pie Chart */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                        Order Breakdown
                      </p>
                      <h2 className="mt-0.5 text-sm font-bold text-slate-900">
                        Fulfillment Pie Chart
                      </h2>
                    </div>

                    <div className="mt-4 flex flex-col items-center gap-4">
                      <div className="relative flex h-28 w-28 flex-shrink-0 items-center justify-center">
                        <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                          <circle
                            cx="70"
                            cy="70"
                            r={radius}
                            fill="none"
                            stroke="#e2e8f0"
                            strokeWidth="18"
                          />
                          {totalOrdersForPie > 0 &&
                            orderSlices.map((slice) => {
                              if (slice.count === 0) return null;
                              const dash = (slice.count / totalOrdersForPie) * circumference;
                              const offset = -cumulativeOffset;
                              cumulativeOffset += dash;
                              return (
                                <circle
                                  key={slice.label}
                                  cx="70"
                                  cy="70"
                                  r={radius}
                                  fill="none"
                                  stroke={slice.color}
                                  strokeWidth="18"
                                  strokeDasharray={`${dash} ${circumference}`}
                                  strokeDashoffset={offset}
                                />
                              );
                            })}
                        </svg>
                        <div className="absolute text-center">
                          <p className="text-xl font-extrabold text-slate-900">
                            {metrics.totalOrders}
                          </p>
                          <p className="text-[10px] font-semibold uppercase text-slate-500">
                            Orders
                          </p>
                        </div>
                      </div>

                      <div className="w-full space-y-1.5 text-xs">
                        {orderSlices.map((slice) => (
                          <div
                            key={slice.label}
                            className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="h-2.5 w-2.5 rounded-full"
                                style={{ backgroundColor: slice.color }}
                              />
                              <span className="font-medium text-slate-700">
                                {slice.label}
                              </span>
                            </div>
                            <span className="font-bold text-slate-900">
                              {slice.count}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* 3. Category Sales Distribution Chart */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <div>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                        Catalog Share
                      </p>
                      <h2 className="mt-0.5 text-sm font-bold text-slate-900">
                        Category Revenue Split
                      </h2>
                    </div>

                    {categoryItems.length === 0 ? (
                      <div className="mt-6 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/70 py-10 text-center">
                        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700">
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            className="h-5 w-5"
                          >
                            <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
                            <path d="M22 12A10 10 0 0 0 12 2v10z" />
                          </svg>
                        </div>
                        <p className="mt-2 text-xs font-semibold text-slate-700">
                          No category sales yet
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Category split appears once orders arrive.
                        </p>
                      </div>
                    ) : (
                      <div className="mt-5 space-y-3">
                        {categoryItems.map((cat, idx) => {
                          const val = Number(cat.revenue) || cat.unitsSold || 0;
                          const pct =
                            categoryTotal > 0
                              ? Math.round((val / categoryTotal) * 100)
                              : 0;
                          return (
                            <div key={cat.id} className="space-y-1 text-xs">
                              <div className="flex items-center justify-between">
                                <span className="truncate font-semibold text-slate-800">
                                  {cat.name}
                                </span>
                                <span className="font-mono text-slate-600">
                                  ₹{cat.revenue} ({pct}%)
                                </span>
                              </div>
                              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                                <div
                                  className="h-full rounded-full transition-all duration-500"
                                  style={{
                                    width: `${Math.max(6, pct)}%`,
                                    backgroundColor: catPalette[idx % catPalette.length],
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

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
