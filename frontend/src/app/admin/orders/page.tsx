"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Container } from "@/components";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

interface AdminOrderRow {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  grandTotal: string;
  guestEmail: string | null;
  user: { email: string } | null;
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
  const [statusFilter, setStatusFilter] = useState("");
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
    <main className="min-h-screen bg-slate-50 p-6">
      <Container className="max-w-6xl space-y-5">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <Link href="/admin" className="text-xs text-slate-500 hover:underline">
            ← Back to Admin Portal
          </Link>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Order Management
          </h1>
        </div>

        <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <input
            type="search"
            placeholder="Search by order number or customer email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-[220px] flex-1 rounded border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          {loading ? (
            <p className="text-sm text-slate-500">Loading orders...</p>
          ) : orders.length === 0 ? (
            <p className="text-sm text-slate-500">No orders found.</p>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-4 text-sm"
              >
                <div>
                  <p className="font-mono font-semibold text-slate-900">
                    {order.orderNumber}
                  </p>
                  <p className="text-xs text-slate-500">
                    {order.user?.email ?? order.guestEmail ?? "Guest"} · Payment:{" "}
                    {order.paymentStatus} · ₹{order.grandTotal}
                  </p>
                </div>

                <div className="flex items-center gap-2">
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
                  {order.status !== "CANCELLED" &&
                    order.status !== "DELIVERED" && (
                      <button
                        type="button"
                        onClick={() => handleCancel(order.id)}
                        className="rounded border border-red-200 px-2.5 py-1 text-xs text-red-600"
                      >
                        Cancel
                      </button>
                    )}
                </div>
              </div>
            ))
          )}
        </div>
      </Container>
    </main>
  );
}
