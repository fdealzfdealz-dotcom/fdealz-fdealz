"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  AdminNotice,
  AdminTable,
  StatusPill,
  statusLabel,
} from "@/components/admin/AdminList";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/formStyles";
import { useAdminList } from "@/components/admin/useAdminList";
import { apiRequest } from "@/services";
import type { ApiResponse } from "@/types";
import { env, formatINR } from "@/utils";
import { formatDate } from "@/utils/format";

interface PaymentRow {
  id: string;
  provider: string;
  providerPaymentId: string | null;
  gatewayReferenceId: string | null;
  displayMethod: string;
  status: string;
  amount: string;
  refundedTotal: string;
  latestRefundStatus: string | null;
  gatewayCharges: string | null;
  settlementStatus: string;
  settlementId: string | null;
  reconciliationNotes: string | null;
  failedReason: string | null;
  paidAt: string | null;
  createdAt: string;
  order: { id: string; orderNumber: string; status: string };
  customer: { name: string; email: string | null; phone: string | null };
  refunds: Array<{
    id: string;
    amount: string;
    status: string;
    reason: string | null;
    createdAt: string;
  }>;
}

interface PaymentSummary {
  successfulAmount: string;
  successfulCount: number;
  pendingCount: number;
  failedCount: number;
  totalRefunded: string;
  refundCount: number;
}

const isCash = (payment: PaymentRow) => payment.provider === "COD";

function paymentStatusLabel(payment: PaymentRow): string {
  if (payment.status === "CAPTURED") return "Paid";
  if (payment.status === "PENDING") {
    return isCash(payment) ? "Collect on delivery" : "Pending";
  }
  return statusLabel(payment.status);
}

export default function AdminPaymentsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [provider, setProvider] = useState("");
  const [method, setMethod] = useState("");
  const [settlementStatus, setSettlementStatus] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [showFilters, setShowFilters] = useState(false);

  const [summary, setSummary] = useState<PaymentSummary | null>(null);
  const [activePayment, setActivePayment] = useState<PaymentRow | null>(null);
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [reconStatus, setReconStatus] = useState("SETTLED");
  const [reconId, setReconId] = useState("");
  const [reconFee, setReconFee] = useState("");
  const [reconNotes, setReconNotes] = useState("");
  const [exporting, setExporting] = useState(false);

  const list = useAdminList<PaymentRow>("/admin/payments", {
    search,
    status,
    provider,
    method,
    settlementStatus,
    startDate: startDate ? `${startDate}T00:00:00` : "",
    endDate: endDate ? `${endDate}T23:59:59.999` : "",
    minAmount,
    maxAmount,
  });

  useEffect(() => {
    apiRequest<ApiResponse<PaymentSummary>>("/admin/payments/summary")
      .then((res) => setSummary(res.data ?? null))
      .catch(() => {});
  }, [list.items]);

  function openPaymentPanel(p: PaymentRow) {
    setActivePayment(p);
    const maxRef = Math.max(0, Number(p.amount) - Number(p.refundedTotal || 0));
    setRefundAmount(maxRef > 0 ? maxRef.toFixed(2) : "");
    setRefundReason("");
    setReconStatus(p.settlementStatus || "SETTLED");
    setReconId(p.settlementId ?? "");
    setReconFee(p.gatewayCharges ?? "");
    setReconNotes(p.reconciliationNotes ?? "");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleRefund(e: FormEvent) {
    e.preventDefault();
    if (!activePayment) return;
    const ok = await list.act(
      () =>
        apiRequest(`/admin/payments/${activePayment.id}/refund`, {
          method: "POST",
          body: JSON.stringify({
            amount: Number(refundAmount),
            reason: refundReason.trim() || "Admin initiated refund",
          }),
        }),
      `Refund of ${formatINR(refundAmount)} initiated for ${activePayment.order.orderNumber}.`
    );
    if (ok) setActivePayment(null);
  }

  async function handleReconcile(e: FormEvent) {
    e.preventDefault();
    if (!activePayment) return;
    const ok = await list.act(
      () =>
        apiRequest(`/admin/payments/${activePayment.id}/reconcile`, {
          method: "POST",
          body: JSON.stringify({
            settlementStatus: reconStatus,
            settlementId: reconId.trim() || undefined,
            gatewayCharges: reconFee.trim() ? Number(reconFee) : undefined,
            notes: reconNotes.trim() || undefined,
          }),
        }),
      `Reconciliation updated for ${activePayment.order.orderNumber}.`
    );
    if (ok) setActivePayment(null);
  }

  async function handleExport(format: "csv" | "xlsx") {
    setExporting(true);
    try {
      const params = new URLSearchParams({ format });
      if (search) params.set("search", search);
      if (status) params.set("status", status);
      if (provider) params.set("provider", provider);
      if (method) params.set("method", method);
      if (settlementStatus) params.set("settlementStatus", settlementStatus);
      if (startDate) params.set("startDate", `${startDate}T00:00:00`);
      if (endDate) params.set("endDate", `${endDate}T23:59:59.999`);
      if (minAmount) params.set("minAmount", minAmount);
      if (maxAmount) params.set("maxAmount", maxAmount);

      const res = await fetch(
        `${env.apiBaseUrl}/admin/payments/export?${params.toString()}`,
        { credentials: "include" }
      );
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fdealz-payments-${new Date().toISOString().slice(0, 10)}.${format === "xlsx" ? "xls" : "csv"}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  return (
    <AdminShell
      title="Payment Management"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search transaction ID, order #, ref ID, customer..."
      headerFilter={
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
          >
            <option value="">All Statuses</option>
            <option value="CAPTURED">Successful</option>
            <option value="PENDING">Pending</option>
            <option value="FAILED">Failed</option>
            <option value="REFUNDED">Refunded</option>
            <option value="PARTIALLY_REFUNDED">Partially Refunded</option>
          </select>
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`h-9 rounded-full border px-3 text-xs font-semibold transition ${
              showFilters
                ? "border-teal-700 bg-teal-50 text-teal-800"
                : "border-slate-200 bg-white text-slate-700 hover:border-teal-600"
            }`}
          >
            Filters
          </button>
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
        </div>
      }
    >
      <div className="space-y-5">
        {summary && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Successful Payments</p>
              <p className="mt-1 font-mono text-xl font-bold text-emerald-700">
                {formatINR(summary.successfulAmount)}
              </p>
              <p className="text-xs text-slate-500">{summary.successfulCount} transactions</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Pending Payments</p>
              <p className="mt-1 text-xl font-bold text-amber-700">{summary.pendingCount}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Failed Payments</p>
              <p className="mt-1 text-xl font-bold text-red-600">{summary.failedCount}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs text-slate-500">Total Refunded</p>
              <p className="mt-1 font-mono text-xl font-bold text-slate-900">
                {formatINR(summary.totalRefunded)}
              </p>
              <p className="text-xs text-slate-500">{summary.refundCount} refunds</p>
            </div>
          </div>
        )}

        {showFilters && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Payment Filters
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatus("");
                  setProvider("");
                  setMethod("");
                  setSettlementStatus("");
                  setStartDate("");
                  setEndDate("");
                  setMinAmount("");
                  setMaxAmount("");
                }}
                className="text-xs font-semibold text-slate-500 hover:text-teal-700"
              >
                Clear all
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label>
                <span className={adminFormLabelClass}>Payment Method</span>
                <select
                  value={method}
                  onChange={(e) => setMethod(e.target.value)}
                  className={adminInputClass}
                >
                  <option value="">All Methods</option>
                  <option value="upi">UPI</option>
                  <option value="credit">Credit Card</option>
                  <option value="debit">Debit Card</option>
                  <option value="netbanking">Net Banking</option>
                  <option value="wallet">Wallet</option>
                  <option value="COD">Cash on Delivery</option>
                </select>
              </label>
              <label>
                <span className={adminFormLabelClass}>Payment Gateway</span>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className={adminInputClass}
                >
                  <option value="">All Gateways</option>
                  <option value="RAZORPAY">Razorpay</option>
                  <option value="STRIPE">Stripe</option>
                  <option value="COD">Cash on Delivery</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                </select>
              </label>
              <label>
                <span className={adminFormLabelClass}>Settlement Status</span>
                <select
                  value={settlementStatus}
                  onChange={(e) => setSettlementStatus(e.target.value)}
                  className={adminInputClass}
                >
                  <option value="">All</option>
                  <option value="SETTLED">Settled</option>
                  <option value="PENDING">Pending</option>
                  <option value="DISPUTED">Disputed</option>
                </select>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className={adminFormLabelClass}>Min ₹</span>
                  <input
                    type="number"
                    min="0"
                    value={minAmount}
                    onChange={(e) => setMinAmount(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Max ₹</span>
                  <input
                    type="number"
                    min="0"
                    value={maxAmount}
                    onChange={(e) => setMaxAmount(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
              </div>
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
            </div>
          </div>
        )}

        <AdminNotice error={list.error} notice={list.notice} />

        {activePayment && (
          <div className={`${adminFormCardClass} space-y-5 border-teal-300`}>
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Transaction Details · {activePayment.order.orderNumber}
                </h2>
                <p className="font-mono text-xs text-slate-500">
                  Txn ID: {activePayment.id} · Gateway Ref:{" "}
                  {activePayment.gatewayReferenceId ?? "N/A"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActivePayment(null)}
                className={adminSecondaryButtonClass}
              >
                Close
              </button>
            </div>

            {activePayment.failedReason && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                <strong>Failed Payment Reason:</strong> {activePayment.failedReason}
              </div>
            )}

            <div className="grid gap-5 lg:grid-cols-2">
              <form onSubmit={handleReconcile} className="space-y-3 rounded-xl border border-slate-200 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  Payment Reconciliation &amp; Settlement
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label>
                    <span className={adminFormLabelClass}>Settlement Status</span>
                    <select
                      value={reconStatus}
                      onChange={(e) => setReconStatus(e.target.value)}
                      className={adminInputClass}
                    >
                      <option value="PENDING">Pending</option>
                      <option value="SETTLED">Settled</option>
                      <option value="DISPUTED">Disputed</option>
                    </select>
                  </label>
                  <label>
                    <span className={adminFormLabelClass}>Settlement / UTR ID</span>
                    <input
                      type="text"
                      placeholder="e.g. setl_..."
                      value={reconId}
                      onChange={(e) => setReconId(e.target.value)}
                      className={adminInputClass}
                    />
                  </label>
                  <label>
                    <span className={adminFormLabelClass}>Gateway Charges (₹)</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="e.g. 12.50"
                      value={reconFee}
                      onChange={(e) => setReconFee(e.target.value)}
                      className={adminInputClass}
                    />
                  </label>
                  <label>
                    <span className={adminFormLabelClass}>Notes</span>
                    <input
                      type="text"
                      value={reconNotes}
                      onChange={(e) => setReconNotes(e.target.value)}
                      className={adminInputClass}
                    />
                  </label>
                </div>
                <button type="submit" disabled={list.busy} className={adminPrimaryButtonClass}>
                  Save Reconciliation
                </button>
              </form>

              <form onSubmit={handleRefund} className="space-y-3 rounded-xl border border-slate-200 p-4">
                <h3 className="text-xs font-bold uppercase tracking-wide text-slate-700">
                  Full / Partial Refund Management
                </h3>
                {activePayment.provider !== "COD" &&
                ["CAPTURED", "PARTIALLY_REFUNDED"].includes(activePayment.status) ? (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <label>
                        <span className={adminFormLabelClass}>Refund Amount (₹)</span>
                        <input
                          type="number"
                          step="0.01"
                          min="1"
                          max={Math.max(
                            0,
                            Number(activePayment.amount) -
                              Number(activePayment.refundedTotal || 0)
                          )}
                          required
                          value={refundAmount}
                          onChange={(e) => setRefundAmount(e.target.value)}
                          className={adminInputClass}
                        />
                      </label>
                      <label>
                        <span className={adminFormLabelClass}>Reason</span>
                        <input
                          type="text"
                          placeholder="Reason for refund"
                          value={refundReason}
                          onChange={(e) => setRefundReason(e.target.value)}
                          className={adminInputClass}
                        />
                      </label>
                    </div>
                    <button
                      type="submit"
                      disabled={list.busy}
                      className="rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
                    >
                      Initiate Refund
                    </button>
                  </>
                ) : (
                  <p className="text-xs text-slate-500">
                    Online refunds are available for captured online transactions.
                  </p>
                )}
              </form>
            </div>
          </div>
        )}

        <AdminTable
          columns={[
            "Transaction / Order",
            "Customer",
            "Method & Ref",
            "Amount & Fees",
            "Refunds",
            "Status & Settlement",
            "Actions",
          ]}
          loading={list.loading}
          isEmpty={list.items.length === 0}
          emptyText="No payments found."
          pagination={list.pagination}
          onPage={list.setPage}
        >
          {list.items.map((payment) => (
            <tr key={payment.id} className="hover:bg-slate-50/70">
              <td className="p-3.5">
                <Link
                  href="/admin/orders"
                  className="font-mono text-xs font-semibold text-teal-800 hover:underline"
                >
                  {payment.order.orderNumber}
                </Link>
                <span className="block font-mono text-[10px] text-slate-500">
                  {payment.id.slice(0, 8)}…
                </span>
                <span className="block text-[11px] text-slate-500">
                  {formatDate(payment.paidAt ?? payment.createdAt)}
                </span>
              </td>
              <td className="p-3.5 text-xs text-slate-700">
                <span className="block font-semibold text-slate-900">
                  {payment.customer.name}
                </span>
                <span className="block text-[11px] text-slate-500">
                  {payment.customer.email ?? payment.customer.phone ?? "—"}
                </span>
              </td>
              <td className="p-3.5 text-xs text-slate-700">
                <span className="block font-semibold">
                  {payment.displayMethod}
                </span>
                <span className="block font-mono text-[11px] text-slate-500">
                  {payment.gatewayReferenceId ?? "No ref"}
                </span>
              </td>
              <td className="whitespace-nowrap p-3.5 font-mono text-xs">
                <div className="font-bold text-slate-900">
                  {formatINR(payment.amount)}
                </div>
                {payment.gatewayCharges && (
                  <div className="text-[11px] text-slate-500">
                    Fee: {formatINR(payment.gatewayCharges)}
                  </div>
                )}
              </td>
              <td className="p-3.5 text-xs">
                {Number(payment.refundedTotal) > 0 ? (
                  <div>
                    <span className="font-mono font-semibold text-amber-700">
                      {formatINR(payment.refundedTotal)}
                    </span>
                    {payment.latestRefundStatus && (
                      <span className="block text-[10px] text-slate-500">
                        {statusLabel(payment.latestRefundStatus)}
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-slate-400">—</span>
                )}
              </td>
              <td className="p-3.5">
                <div className="flex flex-col gap-1">
                  <StatusPill
                    status={payment.status}
                    label={paymentStatusLabel(payment)}
                  />
                  <span className="text-[10px] font-semibold text-slate-500">
                    Settlement: {statusLabel(payment.settlementStatus)}
                  </span>
                </div>
              </td>
              <td className="p-3.5 text-right">
                <button
                  type="button"
                  onClick={() => openPaymentPanel(payment)}
                  className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                >
                  Manage
                </button>
              </td>
            </tr>
          ))}
        </AdminTable>
      </div>
    </AdminShell>
  );
}
