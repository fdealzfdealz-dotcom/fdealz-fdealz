"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { StatusPill } from "@/components/admin/AdminList";
import { AdminShell } from "@/components/admin/AdminShell";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";
import { formatDate } from "@/utils/format";

interface DashboardMetrics {
  totalRevenue: string;
  totalSales: string;
  totalDiscounts: string;
  totalTax: string;
  totalRefunds: string;
  netRevenue: string;
  estimatedProfit: string;
  salesGrowthPercent: number;
  averageOrderValue: string;
  paidOrders?: number;
  dailySales: { amount: string; orders: number };
  monthlySales: { amount: string; orders: number; previousAmount?: string };
  totalOrders: number;
  pendingOrders: number;
  confirmedOrders: number;
  shippedOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  returnedOrders: number;
  refundedOrders: number;
  successfulPayments: number;
  failedPayments: number;
  customers: number;
  newCustomers: number;
  returningCustomers: number;
  lowStockCount: number;
  outOfStockCount: number;
  salesTrend: Array<{
    date: string;
    label: string;
    revenue: number;
    orders: number;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    grandTotal: string;
    placedAt: string;
    customerName: string;
  }>;
  catalog?: {
    categories: { total: number; active: number };
    products: { total: number; active: number; draft: number };
    reviews: { total: number; pending: number; averageRating: string };
    brands: { total: number; active: number };
  };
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

function formatINR(value: string | number): string {
  return `₹${inrFormatter.format(Number(value) || 0)}`;
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);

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
            {/* 1. Primary Revenue, Sales, Growth & AOV KPIs */}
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
                  {plural(metrics.paidOrders ?? 0, "paid order")} · Net{" "}
                  {formatINR(metrics.netRevenue)}
                </p>
              </Link>

              <Link
                href="/admin/orders"
                className="block rounded-2xl border border-slate-200 border-t-4 border-t-teal-600 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Total Sales
                  </p>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      metrics.salesGrowthPercent >= 0
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {metrics.salesGrowthPercent >= 0 ? "+" : ""}
                    {metrics.salesGrowthPercent}% MoM
                  </span>
                </div>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  {formatINR(metrics.totalSales)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Today {formatINR(metrics.dailySales.amount)} · Month{" "}
                  {formatINR(metrics.monthlySales.amount)}
                </p>
              </Link>

              <Link
                href="/admin/orders"
                className="block rounded-2xl border border-slate-200 border-t-4 border-t-slate-800 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Average Order Value
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  {formatINR(metrics.averageOrderValue)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Per paid order · {metrics.totalOrders} total orders
                </p>
              </Link>

              <Link
                href="/admin/coupons"
                className="block rounded-2xl border border-slate-200 border-t-4 border-t-amber-600 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-amber-300 hover:shadow-md"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Total Discounts
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  {formatINR(metrics.totalDiscounts)}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Coupon &amp; promo savings applied
                </p>
              </Link>
            </div>

            {/* 2. Order Statuses & Payments Summary */}
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-7">
              {[
                { label: "Pending", value: metrics.pendingOrders, href: "/admin/orders?status=PENDING", tone: "text-amber-700" },
                { label: "Confirmed", value: metrics.confirmedOrders, href: "/admin/orders?status=CONFIRMED", tone: "text-sky-700" },
                { label: "Shipped", value: metrics.shippedOrders, href: "/admin/orders?status=SHIPPED", tone: "text-indigo-700" },
                { label: "Delivered", value: metrics.deliveredOrders, href: "/admin/orders?status=DELIVERED", tone: "text-teal-700" },
                { label: "Cancelled", value: metrics.cancelledOrders, href: "/admin/orders?status=CANCELLED", tone: "text-red-600" },
                { label: "Returned / Refunded", value: `${metrics.returnedOrders} / ${metrics.refundedOrders}`, href: "/admin/returns", tone: "text-slate-900" },
                { label: "Payments (OK / Fail)", value: `${metrics.successfulPayments} / ${metrics.failedPayments}`, href: "/admin/payments", tone: "text-emerald-700" },
              ].map((card) => (
                <Link
                  key={card.label}
                  href={card.href}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                    {card.label}
                  </p>
                  <p className={`mt-1.5 text-xl font-bold ${card.tone}`}>
                    {card.value}
                  </p>
                </Link>
              ))}
            </div>

            {/* 3. Customers, Catalog, Stock & Revenue/Profit Analysis */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                href="/admin/customers"
                className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Total Customers
                </p>
                <p className="mt-2 text-2xl font-bold text-slate-900">
                  {metrics.customers}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  {metrics.newCustomers} new (30d) · {metrics.returningCustomers}{" "}
                  returning
                </p>
              </Link>

              {metrics.catalog && (
                <Link
                  href="/admin/products"
                  className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300"
                >
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    Total Products
                  </p>
                  <p className="mt-2 text-2xl font-bold text-teal-700">
                    {metrics.catalog.products.total}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {metrics.catalog.products.active} live ·{" "}
                    {metrics.catalog.products.draft} draft
                  </p>
                </Link>
              )}

              <Link
                href="/admin/inventory"
                className="block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-red-300"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Inventory Alerts
                </p>
                <p className="mt-2 text-2xl font-bold text-red-600">
                  {metrics.lowStockCount} low · {metrics.outOfStockCount} out
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Low stock &amp; out-of-stock SKUs
                </p>
              </Link>

              <div className="rounded-2xl border border-teal-200 bg-gradient-to-br from-teal-50/70 to-white p-5 shadow-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-teal-800">
                  Revenue &amp; Profit Analysis
                </p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-900">
                  {formatINR(metrics.estimatedProfit)}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Ex-GST net · Tax {formatINR(metrics.totalTax)} · Refunds{" "}
                  {formatINR(metrics.totalRefunds)}
                </p>
              </div>
            </div>

            {/* 4. Interactive Charts */}
            {(() => {
              const trend = metrics.salesTrend ?? [];
              const maxDayRev = Math.max(...trend.map((d) => d.revenue), 1);
              const activeDay = hoveredDay !== null ? trend[hoveredDay] : null;

              const radius = 52;
              const circumference = 2 * Math.PI * radius;
              const orderSlices = [
                { label: "Delivered", count: metrics.deliveredOrders, color: "#0f766e" },
                { label: "Shipped", count: metrics.shippedOrders, color: "#4f46e5" },
                { label: "Confirmed", count: metrics.confirmedOrders, color: "#0284c7" },
                { label: "Pending", count: metrics.pendingOrders, color: "#d97706" },
                { label: "Cancelled", count: metrics.cancelledOrders, color: "#dc2626" },
              ];
              const totalPie = orderSlices.reduce((s, x) => s + x.count, 0);
              let cumulativeOffset = 0;

              return (
                <div className="grid gap-6 lg:grid-cols-3">
                  {/* Interactive 14-Day Sales Trend Bar Chart */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                          14-Day Sales Trend
                        </p>
                        <h2 className="mt-0.5 text-sm font-bold text-slate-900">
                          Daily Revenue &amp; Orders (Hover bars for details)
                        </h2>
                      </div>
                      <span className="rounded-full bg-teal-50 px-3 py-1 font-mono text-xs font-semibold text-teal-800">
                        {activeDay
                          ? `${activeDay.label}: ${formatINR(activeDay.revenue)} (${activeDay.orders} orders)`
                          : `Month Growth: ${metrics.salesGrowthPercent >= 0 ? "+" : ""}${metrics.salesGrowthPercent}%`}
                      </span>
                    </div>

                    <div className="mt-5 flex h-48 items-end gap-1.5 border-b border-slate-200 px-1 pb-2">
                      {trend.map((day, idx) => {
                        const pct = Math.max(
                          8,
                          Math.round((day.revenue / maxDayRev) * 100)
                        );
                        const isHovered = hoveredDay === idx;
                        return (
                          <div
                            key={day.date}
                            onMouseEnter={() => setHoveredDay(idx)}
                            onMouseLeave={() => setHoveredDay(null)}
                            className="group flex h-full flex-1 flex-col items-center justify-end gap-1"
                          >
                            <div
                              className={`w-full rounded-t-md transition-all duration-200 ${
                                isHovered
                                  ? "bg-teal-600 ring-2 ring-teal-200"
                                  : day.revenue > 0
                                    ? "bg-teal-700/85 hover:bg-teal-600"
                                    : "bg-slate-200"
                              }`}
                              style={{ height: `${pct}%` }}
                              title={`${day.label}: ${formatINR(day.revenue)} (${day.orders} orders)`}
                            />
                          </div>
                        );
                      })}
                    </div>
                    <div className="mt-2 flex justify-between text-[10px] font-medium text-slate-500">
                      <span>{trend[0]?.label}</span>
                      <span>{trend[Math.floor(trend.length / 2)]?.label}</span>
                      <span>{trend[trend.length - 1]?.label}</span>
                    </div>
                  </div>

                  {/* Order Status Donut Chart */}
                  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                      Order Breakdown
                    </p>
                    <h2 className="mt-0.5 text-sm font-bold text-slate-900">
                      Fulfillment Distribution
                    </h2>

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
                          {totalPie > 0 &&
                            orderSlices.map((slice) => {
                              if (slice.count === 0) return null;
                              const dash = (slice.count / totalPie) * circumference;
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

                      <div className="w-full space-y-1 text-xs">
                        {orderSlices.map((slice) => (
                          <div
                            key={slice.label}
                            className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-1"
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
                </div>
              );
            })()}

            {/* 5. Recent Orders & Detailed Tables */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-slate-900">
                    Recent Orders
                  </h2>
                  <Link
                    href="/admin/orders"
                    className="text-xs font-semibold text-teal-700 hover:text-teal-900"
                  >
                    View All Orders →
                  </Link>
                </div>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 text-slate-500">
                      <tr>
                        <th className="py-2">Order</th>
                        <th className="py-2">Customer</th>
                        <th className="py-2">Date</th>
                        <th className="py-2">Status</th>
                        <th className="py-2 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {metrics.recentOrders.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-3 text-slate-400">
                            No recent orders yet.
                          </td>
                        </tr>
                      ) : (
                        metrics.recentOrders.map((o) => (
                          <tr key={o.id}>
                            <td className="py-2 font-mono font-semibold text-slate-900">
                              {o.orderNumber}
                            </td>
                            <td className="py-2 text-slate-700">
                              {o.customerName}
                            </td>
                            <td className="py-2 text-slate-500">
                              {formatDate(o.placedAt)}
                            </td>
                            <td className="py-2">
                              <StatusPill status={o.status} />
                            </td>
                            <td className="py-2 text-right font-mono font-semibold text-slate-900">
                              {formatINR(o.grandTotal)}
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
                  Low Stock &amp; Out-of-Stock Alerts ({metrics.lowStock.length})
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
                              {item.availableStock === 0
                                ? "Out of Stock"
                                : item.availableStock}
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
                  Top-Selling Categories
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
