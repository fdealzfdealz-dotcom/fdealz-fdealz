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
  salesCharts?: {
    daily: Array<{ label: string; revenue: number; orders: number }>;
    weekly: Array<{ label: string; revenue: number; orders: number }>;
    monthly: Array<{ label: string; revenue: number; orders: number }>;
    yearly: Array<{ label: string; revenue: number; orders: number }>;
  };
  paymentMethodDistribution?: Array<{
    provider: string;
    count: number;
    amount: string;
  }>;
  customerGrowth?: Array<{
    label: string;
    count: number;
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

type GlobalFilterPreset =
  | "all"
  | "today"
  | "yesterday"
  | "last_7_days"
  | "last_30_days"
  | "this_month"
  | "last_month"
  | "this_year"
  | "custom";

const GLOBAL_FILTER_OPTIONS: Array<{ id: GlobalFilterPreset; label: string }> = [
  { id: "all", label: "All Time" },
  { id: "today", label: "Today" },
  { id: "yesterday", label: "Yesterday" },
  { id: "last_7_days", label: "Last 7 Days" },
  { id: "last_30_days", label: "Last 30 Days" },
  { id: "this_month", label: "This Month" },
  { id: "last_month", label: "Last Month" },
  { id: "this_year", label: "This Year" },
  { id: "custom", label: "Custom Date Range" },
];

function toInputDateValue(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function resolveDateRange(
  preset: GlobalFilterPreset,
  customStart: string,
  customEnd: string
): { startDate?: string; endDate?: string } {
  const now = new Date();
  const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const endOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

  switch (preset) {
    case "today":
      return {
        startDate: startOfDay(now).toISOString(),
        endDate: endOfDay(now).toISOString(),
      };
    case "yesterday": {
      const y = new Date(now);
      y.setDate(y.getDate() - 1);
      return {
        startDate: startOfDay(y).toISOString(),
        endDate: endOfDay(y).toISOString(),
      };
    }
    case "last_7_days": {
      const s = new Date(now);
      s.setDate(s.getDate() - 6);
      return {
        startDate: startOfDay(s).toISOString(),
        endDate: endOfDay(now).toISOString(),
      };
    }
    case "last_30_days": {
      const s = new Date(now);
      s.setDate(s.getDate() - 29);
      return {
        startDate: startOfDay(s).toISOString(),
        endDate: endOfDay(now).toISOString(),
      };
    }
    case "this_month": {
      const s = new Date(now.getFullYear(), now.getMonth(), 1);
      return {
        startDate: startOfDay(s).toISOString(),
        endDate: endOfDay(now).toISOString(),
      };
    }
    case "last_month": {
      const s = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const e = new Date(now.getFullYear(), now.getMonth(), 0);
      return {
        startDate: startOfDay(s).toISOString(),
        endDate: endOfDay(e).toISOString(),
      };
    }
    case "this_year": {
      const s = new Date(now.getFullYear(), 0, 1);
      return {
        startDate: startOfDay(s).toISOString(),
        endDate: endOfDay(now).toISOString(),
      };
    }
    case "custom": {
      if (!customStart || !customEnd) return {};
      const s = new Date(`${customStart}T00:00:00`);
      const e = new Date(`${customEnd}T23:59:59.999`);
      if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return {};
      return {
        startDate: s.toISOString(),
        endDate: e.toISOString(),
      };
    }
    default:
      return {};
  }
}

export default function AdminDashboardPage() {
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<number | null>(null);
  const [salesPeriod, setSalesPeriod] = useState<
    "daily" | "weekly" | "monthly" | "yearly"
  >("daily");
  const [hoveredCust, setHoveredCust] = useState<number | null>(null);
  const [filterPreset, setFilterPreset] = useState<GlobalFilterPreset>("all");
  const [customStart, setCustomStart] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() - 6);
    return toInputDateValue(d);
  });
  const [customEnd, setCustomEnd] = useState<string>(() =>
    toInputDateValue(new Date())
  );

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const { startDate, endDate } = resolveDateRange(
        filterPreset,
        customStart,
        customEnd
      );
      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      const query = params.toString();
      const res = await apiRequest<ApiResponse<DashboardMetrics>>(
        `/admin/dashboard/metrics${query ? `?${query}` : ""}`
      );
      setMetrics(res.data ?? null);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load metrics"
      );
    } finally {
      setLoading(false);
    }
  }, [filterPreset, customStart, customEnd]);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  const activeFilterLabel =
    GLOBAL_FILTER_OPTIONS.find((f) => f.id === filterPreset)?.label ??
    "All Time";

  return (
    <AdminShell title="Dashboard & Analytics">
      <div className="space-y-6">
        {/* Global Date Filters Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                Global Filters
              </p>
              <p className="text-xs text-slate-500">
                Showing metrics, reports &amp; charts for:{" "}
                <span className="font-semibold text-slate-800">
                  {filterPreset === "custom"
                    ? `${customStart} to ${customEnd}`
                    : activeFilterLabel}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {GLOBAL_FILTER_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setFilterPreset(opt.id);
                    setHoveredDay(null);
                    setHoveredCust(null);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                    filterPreset === opt.id
                      ? "bg-teal-700 text-white shadow-sm"
                      : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300 hover:bg-teal-50/50"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {filterPreset === "custom" && (
            <div className="mt-3 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                From
                <input
                  type="date"
                  value={customStart}
                  max={customEnd}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </label>
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
                To
                <input
                  type="date"
                  value={customEnd}
                  min={customStart}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-900 focus:border-teal-600 focus:outline-none"
                />
              </label>
            </div>
          )}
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
                    {metrics.salesGrowthPercent}%{" "}
                    {filterPreset === "all" ? "MoM" : "vs prev"}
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
                  {metrics.newCustomers} new{filterPreset === "all" ? " (30d)" : ""} ·{" "}
                  {metrics.returningCustomers} returning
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

            {/* 4. Interactive Dashboard Charts (all 6 requested charts) */}
            {(() => {
              const periodSeries =
                metrics.salesCharts?.[salesPeriod] ??
                (metrics.salesTrend ?? []).map((d) => ({
                  label: d.label,
                  revenue: d.revenue,
                  orders: d.orders,
                }));
              const maxPeriodRev = Math.max(
                ...periodSeries.map((d) => d.revenue),
                1
              );
              const activePoint =
                hoveredDay !== null ? periodSeries[hoveredDay] : null;

              // Cumulative / period revenue growth SVG polyline
              const svgW = 480;
              const svgH = 140;
              const padX = 12;
              const padY = 14;
              const growthPts = periodSeries.map((pt, i) => {
                const x =
                  periodSeries.length > 1
                    ? padX + (i / (periodSeries.length - 1)) * (svgW - padX * 2)
                    : svgW / 2;
                const y =
                  svgH -
                  padY -
                  (pt.revenue / maxPeriodRev) * (svgH - padY * 2);
                return { x, y };
              });
              const linePath = growthPts
                .map((p, i) => `${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`)
                .join(" ");
              const areaPath =
                growthPts.length > 0
                  ? `${linePath} L${growthPts[growthPts.length - 1].x.toFixed(1)},${svgH} L${growthPts[0].x.toFixed(1)},${svgH} Z`
                  : "";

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

              const payMethods = metrics.paymentMethodDistribution ?? [];
              const totalPayCount = payMethods.reduce((s, p) => s + p.count, 0);
              const payPalette = ["#0f766e", "#0284c7", "#d97706", "#64748b"];
              let payOffset = 0;

              const categoryItems = metrics.bestSellingCategories.slice(0, 5);
              const categoryTotal = categoryItems.reduce(
                (acc, c) => acc + (Number(c.revenue) || c.unitsSold || 0),
                0
              );
              const catPalette = ["#0f766e", "#14b8a6", "#0284c7", "#0f172a", "#d97706"];

              const custSeries = metrics.customerGrowth ?? [];
              const maxCust = Math.max(...custSeries.map((c) => c.count), 1);
              const activeCust = hoveredCust !== null ? custSeries[hoveredCust] : null;

              return (
                <div className="space-y-6">
                  <div className="grid gap-6 lg:grid-cols-3">
                    {/* Chart 1: Daily / Weekly / Monthly / Yearly Sales */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-2">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                            Sales Breakdown
                          </p>
                          <h2 className="mt-0.5 text-sm font-bold text-slate-900">
                            Daily, Weekly, Monthly &amp; Yearly Sales
                          </h2>
                        </div>
                        <div className="flex flex-wrap items-center gap-1 rounded-full border border-slate-200 bg-slate-50 p-1">
                          {(["daily", "weekly", "monthly", "yearly"] as const).map(
                            (p) => (
                              <button
                                key={p}
                                type="button"
                                onClick={() => {
                                  setSalesPeriod(p);
                                  setHoveredDay(null);
                                }}
                                className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                                  salesPeriod === p
                                    ? "bg-teal-700 text-white shadow-sm"
                                    : "text-slate-600 hover:text-slate-900"
                                }`}
                              >
                                {p}
                              </button>
                            )
                          )}
                        </div>
                      </div>

                      <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                        <span>Hover bars to inspect revenue &amp; orders</span>
                        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 font-mono font-semibold text-teal-800">
                          {activePoint
                            ? `${activePoint.label}: ${formatINR(activePoint.revenue)} (${activePoint.orders} orders)`
                            : `MoM Growth: ${metrics.salesGrowthPercent >= 0 ? "+" : ""}${metrics.salesGrowthPercent}%`}
                        </span>
                      </div>

                      <div className="mt-4 flex h-44 items-end gap-1.5 border-b border-slate-200 px-1 pb-2">
                        {periodSeries.map((pt, idx) => {
                          const pct = Math.max(
                            8,
                            Math.round((pt.revenue / maxPeriodRev) * 100)
                          );
                          const isHovered = hoveredDay === idx;
                          return (
                            <div
                              key={`${salesPeriod}-${pt.label}-${idx}`}
                              onMouseEnter={() => setHoveredDay(idx)}
                              onMouseLeave={() => setHoveredDay(null)}
                              className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                            >
                              <div
                                className={`w-full rounded-t-md transition-all duration-200 ${
                                  isHovered
                                    ? "bg-teal-600 ring-2 ring-teal-200"
                                    : pt.revenue > 0
                                      ? "bg-teal-700/85 hover:bg-teal-600"
                                      : "bg-slate-200"
                                }`}
                                style={{ height: `${pct}%` }}
                                title={`${pt.label}: ${formatINR(pt.revenue)} (${pt.orders} orders)`}
                              />
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-2 flex justify-between text-[10px] font-medium text-slate-500">
                        <span>{periodSeries[0]?.label}</span>
                        <span>
                          {periodSeries[Math.floor(periodSeries.length / 2)]?.label}
                        </span>
                        <span>{periodSeries[periodSeries.length - 1]?.label}</span>
                      </div>
                    </div>

                    {/* Chart 3: Order Status Distribution */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                        Order Status Distribution
                      </p>
                      <h2 className="mt-0.5 text-sm font-bold text-slate-900">
                        Fulfillment Donut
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

                  {/* Row 2 of Charts: Revenue Growth, Category-Wise Sales, Payment Method, Customer Growth */}
                  <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-4">
                    {/* Chart 2: Revenue Growth Area/Line Chart */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                            Revenue Growth
                          </p>
                          <h2 className="mt-0.5 text-sm font-bold text-slate-900">
                            Trajectory ({salesPeriod})
                          </h2>
                        </div>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                            metrics.salesGrowthPercent >= 0
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {metrics.salesGrowthPercent >= 0 ? "+" : ""}
                          {metrics.salesGrowthPercent}%
                        </span>
                      </div>
                      <svg
                        viewBox={`0 0 ${svgW} ${svgH}`}
                        className="mt-4 h-36 w-full overflow-visible"
                      >
                        <defs>
                          <linearGradient id="rev-area-grad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#0f766e" stopOpacity="0.28" />
                            <stop offset="100%" stopColor="#0f766e" stopOpacity="0.02" />
                          </linearGradient>
                        </defs>
                        {areaPath && <path d={areaPath} fill="url(#rev-area-grad)" />}
                        {linePath && (
                          <path
                            d={linePath}
                            fill="none"
                            stroke="#0f766e"
                            strokeWidth="3"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        )}
                        {growthPts.map((p, i) => (
                          <circle
                            key={i}
                            cx={p.x}
                            cy={p.y}
                            r="3.5"
                            fill="#0f766e"
                            stroke="#ffffff"
                            strokeWidth="1.5"
                          />
                        ))}
                      </svg>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Net revenue {formatINR(metrics.netRevenue)}
                      </p>
                    </div>

                    {/* Chart 4: Category-Wise Sales */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                        Category-Wise Sales
                      </p>
                      <h2 className="mt-0.5 text-sm font-bold text-slate-900">
                        Revenue Split
                      </h2>
                      {categoryItems.length === 0 ? (
                        <p className="mt-8 text-center text-xs text-slate-400">
                          No category sales recorded yet.
                        </p>
                      ) : (
                        <div className="mt-4 space-y-2.5">
                          {categoryItems.map((cat, idx) => {
                            const val = Number(cat.revenue) || cat.unitsSold || 0;
                            const pct =
                              categoryTotal > 0
                                ? Math.round((val / categoryTotal) * 100)
                                : 0;
                            return (
                              <div key={cat.id} className="space-y-1 text-xs">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="truncate font-semibold text-slate-800">
                                    {cat.name}
                                  </span>
                                  <span className="font-mono text-[11px] text-slate-600">
                                    {pct}%
                                  </span>
                                </div>
                                <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                  <div
                                    className="h-full rounded-full"
                                    style={{
                                      width: `${Math.max(6, pct)}%`,
                                      backgroundColor:
                                        catPalette[idx % catPalette.length],
                                    }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Chart 5: Payment Method Distribution */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                        Payment Methods
                      </p>
                      <h2 className="mt-0.5 text-sm font-bold text-slate-900">
                        Gateway Distribution
                      </h2>
                      {payMethods.length === 0 ? (
                        <p className="mt-8 text-center text-xs text-slate-400">
                          No payments recorded yet.
                        </p>
                      ) : (
                        <div className="mt-4 flex flex-col items-center gap-3">
                          <div className="relative flex h-24 w-24 items-center justify-center">
                            <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
                              <circle
                                cx="70"
                                cy="70"
                                r={radius}
                                fill="none"
                                stroke="#e2e8f0"
                                strokeWidth="18"
                              />
                              {totalPayCount > 0 &&
                                payMethods.map((pm, idx) => {
                                  const dash = (pm.count / totalPayCount) * circumference;
                                  const offset = -payOffset;
                                  payOffset += dash;
                                  return (
                                    <circle
                                      key={pm.provider}
                                      cx="70"
                                      cy="70"
                                      r={radius}
                                      fill="none"
                                      stroke={payPalette[idx % payPalette.length]}
                                      strokeWidth="18"
                                      strokeDasharray={`${dash} ${circumference}`}
                                      strokeDashoffset={offset}
                                    />
                                  );
                                })}
                            </svg>
                            <span className="absolute text-sm font-bold text-slate-900">
                              {totalPayCount}
                            </span>
                          </div>
                          <div className="w-full space-y-1 text-xs">
                            {payMethods.map((pm, idx) => (
                              <div
                                key={pm.provider}
                                className="flex items-center justify-between rounded-lg bg-slate-50 px-2.5 py-1"
                              >
                                <span className="flex items-center gap-1.5 font-medium text-slate-700">
                                  <span
                                    className="h-2 w-2 rounded-full"
                                    style={{
                                      backgroundColor:
                                        payPalette[idx % payPalette.length],
                                    }}
                                  />
                                  {pm.provider}
                                </span>
                                <span className="font-mono font-semibold text-slate-900">
                                  {pm.count} ({formatINR(pm.amount)})
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Chart 6: Customer Growth Chart */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                            Customer Growth
                          </p>
                          <h2 className="mt-0.5 text-sm font-bold text-slate-900">
                            6-Month Signups
                          </h2>
                        </div>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                          {activeCust
                            ? `${activeCust.label}: ${activeCust.count}`
                            : `${metrics.customers} total`}
                        </span>
                      </div>

                      <div className="mt-4 flex h-32 items-end gap-2 border-b border-slate-200 px-1 pb-2">
                        {custSeries.map((cm, idx) => {
                          const pct = Math.max(
                            10,
                            Math.round((cm.count / maxCust) * 100)
                          );
                          return (
                            <div
                              key={cm.label}
                              onMouseEnter={() => setHoveredCust(idx)}
                              onMouseLeave={() => setHoveredCust(null)}
                              className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                            >
                              <span className="text-[10px] font-semibold text-slate-600">
                                {cm.count}
                              </span>
                              <div
                                className={`w-full rounded-t-md transition-all ${
                                  hoveredCust === idx
                                    ? "bg-sky-600 ring-2 ring-sky-200"
                                    : "bg-slate-800 hover:bg-sky-600"
                                }`}
                                style={{ height: `${pct}%` }}
                                title={`${cm.label}: ${cm.count} new customers`}
                              />
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-1.5 flex justify-between text-[10px] font-medium text-slate-500">
                        {custSeries.map((cm) => (
                          <span key={cm.label}>{cm.label}</span>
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
