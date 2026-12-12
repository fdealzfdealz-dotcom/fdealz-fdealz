"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

interface AdminOrderRow {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  grandTotal: string;
  guestEmail: string | null;
  user: {
    email: string;
    customerProfile: { customerNumber: string | null } | null;
  } | null;
  placedAt: string;
}

const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "PACKED",
  "SHIPPED",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "CANCELLED",
];

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<AdminOrderRow[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState(() => {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams(window.location.search);
    return params.get("status") ?? "";
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = new URLSearchParams();
      if (search) qs.set("search", search);
      if (statusFilter) qs.set("status", statusFilter);
      const res = await apiRequest<ApiResponse<{ items: AdminOrderRow[] }>>(
        `/admin/orders?${qs.toString()}`
      );
      setOrders(res.data?.items ?? []);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load orders"
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  async function handleStatusUpdate(orderId: string, status: string) {
    setError(null);
    try {
      await apiRequest(`/admin/orders/${orderId}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadOrders();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Status update failed"
      );
    }
  }

  async function handleCancel(orderId: string) {
    setError(null);
    try {
      await apiRequest(`/admin/orders/${orderId}/cancel`, {
        method: "POST",
        body: JSON.stringify({ reason: "Cancelled by admin" }),
      });
      await loadOrders();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Cancellation failed"
      );
    }
  }

  return (
    <AdminShell
      title="Order Management"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search by order number or customer email..."
      headerFilter={
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-teal-600 focus:border-teal-700 focus:outline-none"
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      }
    >
      <div className="space-y-5">
        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <p className="p-5 text-sm text-slate-500">Loading orders...</p>
          ) : orders.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No orders found.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5">Order #</th>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Payment</th>
                  <th className="p-3.5">Total</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-mono font-semibold text-slate-900">
                      {order.orderNumber}
                    </td>
                    <td className="p-3.5 text-xs text-slate-600">
                      {order.user?.customerProfile?.customerNumber && (
                        <span className="block font-mono font-semibold text-slate-800">
                          {order.user.customerProfile.customerNumber}
                        </span>
                      )}
                      {order.user?.email ?? order.guestEmail ?? "Guest"}
                    </td>
                    <td className="p-3.5 text-xs font-medium text-slate-700">
                      {order.paymentStatus}
                    </td>
                    <td className="p-3.5 font-mono text-xs font-semibold text-slate-900">
                      ₹{order.grandTotal}
                    </td>
                    <td className="p-3.5">
                      <select
                        value={order.status}
                        onChange={(e) =>
                          handleStatusUpdate(order.id, e.target.value)
                        }
                        className="rounded border border-slate-300 px-2 py-1 text-xs"
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="p-3.5 text-right">
                      {order.status !== "CANCELLED" &&
                        order.status !== "DELIVERED" && (
                          <button
                            type="button"
                            onClick={() => handleCancel(order.id)}
                            className="rounded border border-red-200 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50"
                          >
                            Cancel
                          </button>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
