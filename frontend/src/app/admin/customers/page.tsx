"use client";

import { useEffect, useState } from "react";
import { EyeIcon } from "@/components/admin/AdminActionIcons";
import { AdminShell } from "@/components/admin/AdminShell";
import { apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

interface CustomerRow {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  isActive: boolean;
  createdAt?: string;
  customerProfile?: {
    companyName: string | null;
    taxId: string | null;
  } | null;
  _count: { orders: number };
}

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState<CustomerRow[]>([]);
  const [viewingCustomer, setViewingCustomer] = useState<CustomerRow | null>(null);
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
      searchPlaceholder="Search customers by email, name, or phone..."
    >
      <div className="space-y-4">
        {viewingCustomer && (
          <div className="rounded-xl border border-teal-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Customer Profile
                </p>
                <h3 className="text-base font-bold text-slate-900">
                  {[viewingCustomer.firstName, viewingCustomer.lastName]
                    .filter(Boolean)
                    .join(" ") || viewingCustomer.email}
                </h3>
                <p className="text-xs text-slate-500">{viewingCustomer.email}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingCustomer(null)}
                className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Mobile Number
                </p>
                <p className="mt-0.5 font-medium text-slate-800">
                  {viewingCustomer.phone || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Company Name
                </p>
                <p className="mt-0.5 font-medium text-slate-800">
                  {viewingCustomer.customerProfile?.companyName || "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  GSTIN / Tax ID
                </p>
                <p className="mt-0.5 font-mono font-medium text-slate-800">
                  {viewingCustomer.customerProfile?.taxId || "—"}
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-3">Customer</th>
                <th className="p-3">Email</th>
                <th className="p-3">Mobile</th>
                <th className="p-3">Company / GSTIN</th>
                <th className="p-3">Orders</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-5 text-slate-500">
                    No customers found.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="p-3 font-medium text-slate-900">
                      {[c.firstName, c.lastName].filter(Boolean).join(" ") || "—"}
                    </td>
                    <td className="p-3 text-xs text-slate-700">{c.email}</td>
                    <td className="p-3 text-xs text-slate-700">
                      {c.phone || "—"}
                    </td>
                    <td className="p-3 text-xs text-slate-600">
                      {c.customerProfile?.companyName || c.customerProfile?.taxId
                        ? [
                            c.customerProfile?.companyName,
                            c.customerProfile?.taxId,
                          ]
                            .filter(Boolean)
                            .join(" · ")
                        : "—"}
                    </td>
                    <td className="p-3 text-xs font-semibold text-slate-800">
                      {c._count.orders}
                    </td>
                    <td className="p-3 text-xs">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          c.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {c.isActive ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="p-3 text-right">
                      <button
                        type="button"
                        onClick={() => setViewingCustomer(c)}
                        aria-label="View Customer Details"
                        title="View Customer Details"
                        className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-800 transition hover:bg-teal-100"
                      >
                        <EyeIcon />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AdminShell>
  );
}
