"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminFormLabelClass,
  adminInputClass,
} from "@/components/admin/formStyles";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";
import { env, formatINR } from "@/utils";

const REPORT_TYPES = [
  { id: "daily", label: "Daily Sales Report" },
  { id: "weekly", label: "Weekly Sales Report" },
  { id: "monthly", label: "Monthly Sales Report" },
  { id: "yearly", label: "Yearly Sales Report" },
  { id: "custom", label: "Custom Date Range Report" },
  { id: "product", label: "Product-Wise Sales Report" },
  { id: "category", label: "Category-Wise Sales Report" },
  { id: "customer", label: "Customer-Wise Sales Report" },
  { id: "location", label: "Location-Wise Sales Report" },
  { id: "payment", label: "Payment Report" },
  { id: "order", label: "Order Report" },
  { id: "inventory", label: "Inventory Report" },
  { id: "coupon", label: "Coupon Utilization Report" },
  { id: "tax", label: "Tax & GST Report" },
  { id: "shipping", label: "Shipping Charges Report" },
  { id: "cancellation", label: "Cancellation Report" },
  { id: "return_refund", label: "Return & Refund Report" },
  { id: "revenue", label: "Revenue Report" },
  { id: "profit_loss", label: "Profit & Loss Report" },
] as const;

interface FinancialSummary {
  grossSales: number;
  totalDiscounts: number;
  totalRefunds: number;
  netSales: number;
  taxCollected: number;
  shippingRevenue: number;
  totalRevenue: number;
  cashCollected: number;
  costOfGoodsSold: number;
  paymentGatewayCharges: number;
  shippingExpenses: number;
  grossProfit: number;
  estimatedNetProfit: number;
  orderCount: number;
  cancelledCount: number;
}

interface ReportData {
  reportType: string;
  range: { start: string; end: string };
  summary: FinancialSummary;
  comparison: {
    previous: FinancialSummary;
    growth: Record<string, number>;
  } | null;
  columns: string[];
  rows: Array<Record<string, string | number>>;
  chartSeries: Array<{ label: string; value: number; secondary?: number }>;
}

function toInputDate(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function GrowthPill({ pct }: { pct?: number }) {
  if (pct === undefined) return null;
  const pos = pct >= 0;
  return (
    <span
      className={`ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
        pos ? "bg-emerald-50 text-emerald-700" : "bg-red-50 text-red-700"
      }`}
    >
      {pos ? "+" : ""}
      {pct}%
    </span>
  );
}

export default function AdminReportsPage() {
  const [reportType, setReportType] = useState<string>("daily");
  const [startDate, setStartDate] = useState<string>(() =>
    toInputDate(new Date(Date.now() - 29 * 86400000))
  );
  const [endDate, setEndDate] = useState<string>(() => toInputDate(new Date()));
  const [product, setProduct] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [customer, setCustomer] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [orderStatus, setOrderStatus] = useState("");
  const [comparePrevious, setComparePrevious] = useState(true);

  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [data, setData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [sortCol, setSortCol] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [exporting, setExporting] = useState(false);

  useEffect(() => {
    apiRequest<ApiResponse<Array<{ id: string; name: string }>>>("/categories")
      .then((res) => setCategories(Array.isArray(res.data) ? res.data : []))
      .catch(() => {});
  }, []);

  const buildQuery = useCallback(() => {
    const params = new URLSearchParams({ reportType });
    if (startDate) params.set("startDate", `${startDate}T00:00:00`);
    if (endDate) params.set("endDate", `${endDate}T23:59:59.999`);
    if (product.trim()) params.set("product", product.trim());
    if (categoryId) params.set("categoryId", categoryId);
    if (customer.trim()) params.set("customer", customer.trim());
    if (paymentMethod) params.set("paymentMethod", paymentMethod);
    if (orderStatus) params.set("orderStatus", orderStatus);
    if (comparePrevious) params.set("comparePrevious", "true");
    return params;
  }, [
    reportType,
    startDate,
    endDate,
    product,
    categoryId,
    customer,
    paymentMethod,
    orderStatus,
    comparePrevious,
  ]);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    setSortCol(null);
    setHoveredIdx(null);
    try {
      const params = buildQuery();
      const res = await apiRequest<ApiResponse<ReportData>>(
        `/admin/reports?${params.toString()}`
      );
      setData(res.data ?? null);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load report"
      );
    } finally {
      setLoading(false);
    }
  }, [buildQuery]);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const sortedRows = useMemo(() => {
    if (!data) return [];
    if (!sortCol) return data.rows;
    return [...data.rows].sort((a, b) => {
      const av = a[sortCol];
      const bv = b[sortCol];
      const an = Number(av);
      const bn = Number(bv);
      if (!Number.isNaN(an) && !Number.isNaN(bn)) {
        return sortDir === "asc" ? an - bn : bn - an;
      }
      return sortDir === "asc"
        ? String(av ?? "").localeCompare(String(bv ?? ""))
        : String(bv ?? "").localeCompare(String(av ?? ""));
    });
  }, [data, sortCol, sortDir]);

  function toggleSort(col: string) {
    if (sortCol === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortCol(col);
      setSortDir("desc");
    }
  }

  async function handleExport(format: "csv" | "xlsx") {
    setExporting(true);
    try {
      const params = buildQuery();
      params.set("format", format);
      const res = await fetch(
        `${env.apiBaseUrl}/admin/reports/export?${params.toString()}`,
        { credentials: "include" }
      );
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fdealz-${reportType}-report-${new Date().toISOString().slice(0, 10)}.${format === "xlsx" ? "xls" : "csv"}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  const reportTitle =
    REPORT_TYPES.find((r) => r.id === reportType)?.label ?? "Sales Report";

  return (
    <AdminShell
      title="Sales & Financial Reports"
      headerFilter={
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport("csv")}
            className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-teal-600 disabled:opacity-50"
          >
            Export CSV
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport("xlsx")}
            className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-teal-600 disabled:opacity-50"
          >
            Export Excel
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="h-9 rounded-full bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800"
          >
            Print / Save PDF
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Report Selector & Advanced Filters */}
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm print:hidden">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <label>
              <span className={adminFormLabelClass}>Report Type</span>
              <select
                value={reportType}
                onChange={(e) => setReportType(e.target.value)}
                className={adminInputClass}
              >
                {REPORT_TYPES.map((rt) => (
                  <option key={rt.id} value={rt.id}>
                    {rt.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={adminFormLabelClass}>From Date</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={adminInputClass}
              />
            </label>
            <label>
              <span className={adminFormLabelClass}>To Date</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className={adminInputClass}
              />
            </label>
            <label>
              <span className={adminFormLabelClass}>Category</span>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className={adminInputClass}
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={adminFormLabelClass}>Product / SKU</span>
              <input
                type="text"
                placeholder="Product name or SKU"
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                className={adminInputClass}
              />
            </label>
            <label>
              <span className={adminFormLabelClass}>Customer</span>
              <input
                type="text"
                placeholder="Name or email"
                value={customer}
                onChange={(e) => setCustomer(e.target.value)}
                className={adminInputClass}
              />
            </label>
            <label>
              <span className={adminFormLabelClass}>Payment Method</span>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className={adminInputClass}
              >
                <option value="">All Methods</option>
                <option value="RAZORPAY">Razorpay</option>
                <option value="STRIPE">Stripe</option>
                <option value="COD">Cash on Delivery</option>
                <option value="BANK_TRANSFER">Bank Transfer</option>
              </select>
            </label>
            <label>
              <span className={adminFormLabelClass}>Order Status</span>
              <select
                value={orderStatus}
                onChange={(e) => setOrderStatus(e.target.value)}
                className={adminInputClass}
              >
                <option value="">All Non-Cancelled</option>
                <option value="PENDING">Pending</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="SHIPPED">Shipped</option>
                <option value="DELIVERED">Delivered</option>
                <option value="CANCELLED">Cancelled</option>
                <option value="REFUNDED">Refunded</option>
              </select>
            </label>
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
            <label className="flex cursor-pointer items-center gap-2 font-medium text-slate-700">
              <input
                type="checkbox"
                checked={comparePrevious}
                onChange={(e) => setComparePrevious(e.target.checked)}
                className="h-4 w-4 accent-teal-700"
              />
              Compare with previous equal period (show % growth)
            </label>
            <span className="text-slate-500">
              Active Report: <strong className="text-slate-800">{reportTitle}</strong>
            </span>
          </div>
        </div>

        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading || !data ? (
          <p className="text-sm text-slate-500">Generating financial report...</p>
        ) : (
          <>
            {/* Financial Calculations & P&L Summary */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">
                  Gross Sales ({data.summary.orderCount} orders)
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900">
                  {formatINR(data.summary.grossSales)}
                  <GrowthPill pct={data.comparison?.growth.grossSales} />
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Discounts −{formatINR(data.summary.totalDiscounts)} · Refunds −
                  {formatINR(data.summary.totalRefunds)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">Net Sales (Ex-Tax &amp; Shipping)</p>
                <p className="mt-1 font-mono text-lg font-bold text-teal-800">
                  {formatINR(data.summary.netSales)}
                  <GrowthPill pct={data.comparison?.growth.netSales} />
                </p>
                <p className="mt-1 text-[11px] text-slate-500">
                  Tax {formatINR(data.summary.taxCollected)} · Shipping{" "}
                  {formatINR(data.summary.shippingRevenue)}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 bg-white p-4">
                <p className="text-xs text-slate-500">Total Revenue vs Cash Collected</p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900">
                  {formatINR(data.summary.totalRevenue)}
                  <GrowthPill pct={data.comparison?.growth.totalRevenue} />
                </p>
                <p className="mt-1 text-[11px] text-emerald-700">
                  Cash Collected: <strong>{formatINR(data.summary.cashCollected)}</strong>
                  <GrowthPill pct={data.comparison?.growth.cashCollected} />
                </p>
              </div>
              <div className="rounded-xl border border-teal-200 bg-teal-50/50 p-4">
                <p className="text-xs text-teal-900">Gross Profit &amp; Est. Net Profit</p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900">
                  {formatINR(data.summary.estimatedNetProfit)}
                  <GrowthPill pct={data.comparison?.growth.estimatedNetProfit} />
                </p>
                <p className="mt-1 text-[11px] text-slate-600">
                  Gross Profit {formatINR(data.summary.grossProfit)} · COGS{" "}
                  {formatINR(data.summary.costOfGoodsSold)} · Fees{" "}
                  {formatINR(data.summary.paymentGatewayCharges)}
                </p>
              </div>
            </div>

            {/* Interactive Chart */}
            {data.chartSeries.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                      Interactive Visualization
                    </p>
                    <h2 className="text-sm font-bold text-slate-900">
                      {reportTitle}
                    </h2>
                  </div>
                  {hoveredIdx !== null && data.chartSeries[hoveredIdx] && (
                    <span className="rounded-full bg-teal-50 px-3 py-1 font-mono text-xs font-semibold text-teal-800">
                      {data.chartSeries[hoveredIdx].label}:{" "}
                      {formatINR(data.chartSeries[hoveredIdx].value)}
                    </span>
                  )}
                </div>
                {(() => {
                  const maxVal = Math.max(
                    ...data.chartSeries.map((c) => Math.abs(c.value)),
                    1
                  );
                  return (
                    <>
                      <div className="mt-4 flex h-44 items-end gap-1.5 border-b border-slate-200 px-1 pb-2">
                        {data.chartSeries.map((pt, idx) => {
                          const pct = Math.max(
                            8,
                            Math.round((Math.abs(pt.value) / maxVal) * 100)
                          );
                          return (
                            <div
                              key={`${pt.label}-${idx}`}
                              onMouseEnter={() => setHoveredIdx(idx)}
                              onMouseLeave={() => setHoveredIdx(null)}
                              className="flex h-full flex-1 flex-col items-center justify-end"
                            >
                              <div
                                className={`w-full rounded-t-md transition-all ${
                                  hoveredIdx === idx
                                    ? "bg-teal-600 ring-2 ring-teal-200"
                                    : pt.value >= 0
                                      ? "bg-teal-700/85"
                                      : "bg-red-500"
                                }`}
                                style={{ height: `${pct}%` }}
                                title={`${pt.label}: ${pt.value}`}
                              />
                            </div>
                          );
                        })}
                      </div>
                      <div className="mt-2 flex justify-between text-[10px] text-slate-500">
                        <span>{data.chartSeries[0]?.label}</span>
                        <span>
                          {
                            data.chartSeries[
                              Math.floor(data.chartSeries.length / 2)
                            ]?.label
                          }
                        </span>
                        <span>
                          {data.chartSeries[data.chartSeries.length - 1]?.label}
                        </span>
                      </div>
                    </>
                  );
                })()}
              </div>
            )}

            {/* Sortable Data Table */}
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
              {sortedRows.length === 0 ? (
                <p className="p-6 text-sm text-slate-500">
                  No data matching the selected filters.
                </p>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      {data.columns.map((col) => (
                        <th
                          key={col}
                          onClick={() => toggleSort(col)}
                          className="cursor-pointer select-none whitespace-nowrap p-3.5 hover:text-teal-700"
                        >
                          {col}{" "}
                          {sortCol === col ? (sortDir === "asc" ? "▲" : "▼") : ""}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sortedRows.map((row, rIdx) => (
                      <tr key={rIdx} className="hover:bg-slate-50/70">
                        {data.columns.map((col) => (
                          <td
                            key={col}
                            className="whitespace-nowrap p-3.5 font-mono text-slate-800"
                          >
                            {row[col] ?? "—"}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        )}
      </div>
    </AdminShell>
  );
}
