"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

interface PaymentRow {
  id: string;
  provider: string;
  status: string;
  amount: string;
  order: { orderNumber: string };
  refunds: Array<{ id: string; amount: string; status: string }>;
}

export default function AdminPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRow[]>([]);

  useEffect(() => {
    apiRequest<ApiResponse<PaymentRow[]>>("/admin/payments")
      .then((res) => setPayments(res.data ?? []))
      .catch(() => setPayments([]));
  }, []);

  return (
    <AdminShell title="Payments & Refunds">
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="p-3">Order</th>
              <th className="p-3">Provider</th>
              <th className="p-3">Amount</th>
              <th className="p-3">Status</th>
              <th className="p-3">Refunds</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {payments.map((p) => (
              <tr key={p.id}>
                <td className="p-3 font-mono">{p.order.orderNumber}</td>
                <td className="p-3">{p.provider}</td>
                <td className="p-3 font-mono">₹{p.amount}</td>
                <td className="p-3">{p.status}</td>
                <td className="p-3 text-xs">{p.refunds.length} refund(s)</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AdminShell>
  );
}
