"use client";

import { useState } from "react";
import {
  AdminNotice,
  AdminTable,
  StatusPill,
  statusLabel,
} from "@/components/admin/AdminList";
import { AdminShell } from "@/components/admin/AdminShell";
import { useAdminList } from "@/components/admin/useAdminList";
import { formatINR } from "@/utils";
import { formatDate } from "@/utils/format";

interface PaymentRow {
  id: string;
  provider: string;
  status: string;
  amount: string;
  createdAt: string;
  order: { orderNumber: string };
}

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
  const list = useAdminList<PaymentRow>("/admin/payments", { search });

  return (
    <AdminShell
      title="Payments"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search by order number, customer name, email or phone..."
    >
      <div className="space-y-5">
        <AdminNotice error={list.error} notice={list.notice} />
        <AdminTable
          columns={["Order", "Paid By", "Amount", "Status"]}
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
            </tr>
          ))}
        </AdminTable>
      </div>
    </AdminShell>
  );
}
