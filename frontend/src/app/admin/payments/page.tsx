"use client";

import { useState } from "react";
import {
  AdminNotice,
  AdminTable,
  StatusPill,
  statusLabel,
} from "@/components/admin/AdminList";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { adminFormLabelClass, adminInputClass } from "@/components/admin/formStyles";
import { useAdminList } from "@/components/admin/useAdminList";
import { apiRequest } from "@/services";
import { formatINR } from "@/utils";
import { formatDate } from "@/utils/format";

interface PaymentRow {
  id: string;
  provider: string;
  status: string;
  amount: string;
  createdAt: string;
  order: { orderNumber: string };
  refunds: Array<{ id: string; amount: string; status: string; reason: string | null }>;
}

const refundable = (payment: PaymentRow) =>
  ["CAPTURED", "PARTIALLY_REFUNDED"].includes(payment.status)
    ? Number(payment.amount) -
      payment.refunds
        .filter((r) => r.status !== "FAILED")
        .reduce((sum, r) => sum + Number(r.amount), 0)
    : 0;

const isCash = (payment: PaymentRow) => payment.provider === "COD";

function paymentStatusLabel(payment: PaymentRow): string {
  if (payment.status === "CAPTURED") return "Paid";
  if (payment.status === "PENDING") {
    return isCash(payment) ? "Collect on delivery" : "Not paid yet";
  }
  return statusLabel(payment.status);
}

export default function AdminPaymentsPage() {
  const [search, setSearch] = useState("");
  const [refunding, setRefunding] = useState<PaymentRow | null>(null);
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  const list = useAdminList<PaymentRow>("/admin/payments", { search });

  function handleRefund() {
    if (!refunding) return;
    const payment = refunding;
    setRefunding(null);
    void list.act(
      () =>
        apiRequest(`/admin/payments/${payment.id}/refund`, {
          method: "POST",
          body: JSON.stringify({ amount: Number(amount), reason: reason.trim() }),
        }),
      isCash(payment)
        ? `Refund of ${formatINR(amount)} recorded for ${payment.order.orderNumber}.`
        : `Refund of ${formatINR(amount)} sent for ${payment.order.orderNumber}.`
    );
  }

  return (
    <AdminShell
      title="Payments & Refunds"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search by order number..."
    >
      <div className="space-y-5">
        <AdminNotice error={list.error} notice={list.notice} />
        <AdminTable
          columns={["Order", "Paid By", "Amount", "Status", "Refunds", "Actions"]}
          loading={list.loading}
          isEmpty={list.items.length === 0}
          emptyText="No payments found."
          pagination={list.pagination}
          onPage={list.setPage}
        >
          {list.items.map((payment) => (
            <tr key={payment.id} className="hover:bg-slate-50/70">
              <td className="p-3.5">
                <span className="font-mono font-semibold text-slate-900">
                  {payment.order.orderNumber}
                </span>
                <span className="block text-xs text-slate-500">
                  {formatDate(payment.createdAt)}
                </span>
              </td>
              <td className="p-3.5 text-xs text-slate-700">
                {isCash(payment) ? "Cash on Delivery" : statusLabel(payment.provider)}
              </td>
              <td className="whitespace-nowrap p-3.5 font-semibold tabular-nums text-slate-900">
                {formatINR(payment.amount)}
              </td>
              <td className="p-3.5">
                <StatusPill
                  status={payment.status}
                  label={paymentStatusLabel(payment)}
                />
              </td>
              <td className="p-3.5 text-xs text-slate-600">
                {payment.refunds.length === 0
                  ? "—"
                  : payment.refunds.map((refund) => (
                      <span key={refund.id} className="block">
                        {formatINR(refund.amount)} · {statusLabel(refund.status)}
                      </span>
                    ))}
              </td>
              <td className="p-3.5 text-right">
                {refundable(payment) > 0 && (
                  <button
                    type="button"
                    disabled={list.busy}
                    onClick={() => {
                      setAmount(refundable(payment).toFixed(2));
                      setReason("");
                      setRefunding(payment);
                    }}
                    className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
                  >
                    Refund
                  </button>
                )}
              </td>
            </tr>
          ))}
        </AdminTable>
      </div>

      {refunding && (
        <ConfirmDialog
          open
          title={`Refund ${refunding.order.orderNumber}?`}
          description={
            isCash(refunding)
              ? "This was a cash order, so no money moves from here. Pay the customer yourself first (UPI or bank transfer), then record it."
              : "The money goes back to the customer through Razorpay. This can't be undone."
          }
          confirmLabel={isCash(refunding) ? "Record Refund" : "Send Refund"}
          onConfirm={handleRefund}
          onCancel={() => setRefunding(null)}
        >
          <label className="block">
            <span className={adminFormLabelClass}>
              Amount (up to {formatINR(refundable(refunding))}) *
            </span>
            <input
              type="number"
              required
              min="1"
              max={refundable(refunding).toFixed(2)}
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className={adminInputClass}
            />
          </label>
          <label className="block">
            <span className={adminFormLabelClass}>Reason *</span>
            <input
              type="text"
              required
              minLength={3}
              maxLength={500}
              placeholder="e.g. Order cancelled"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className={adminInputClass}
            />
          </label>
        </ConfirmDialog>
      )}
    </AdminShell>
  );
}
