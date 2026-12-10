"use client";

import { useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

interface CustomerRow {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  isActive: boolean;
  _count: { orders: number };
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const qs = search ? `?search=${encodeURIComponent(search)}` : "";
    apiRequest<ApiResponse<{ items: CustomerRow[] }>>(`/admin/customers${qs}`)
      .then((res) => setCustomers(res.data?.items ?? []))
      .catch(() => setCustomers([]));
  }, [search]);

  return (
    <AdminShell
      title="Customers"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search customers by email or name..."
    >
      <div className="space-y-4">
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-3">Email</th>
                <th className="p-3">Name</th>
                <th className="p-3">Orders</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="p-3">{c.email}</td>
                  <td className="p-3">
                    {[c.firstName, c.lastName].filter(Boolean).join(" ") || "—"}
                  </td>
                  <td className="p-3">{c._count.orders}</td>
                  <td className="p-3">{c.isActive ? "Active" : "Disabled"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
