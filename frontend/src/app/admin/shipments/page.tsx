"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
} from "@/components/admin/formStyles";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

interface ShipmentRow {
  id: string;
  carrier: string;
  awbCode: string | null;
  trackingNumber: string | null;
  labelUrl: string | null;
  status: string;
  order: { id: string; orderNumber: string; status: string };
}

export default function AdminShipmentsPage() {
  const [shipments, setShipments] = useState<ShipmentRow[]>([]);
  const [orderIdInput, setOrderIdInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadShipments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<ApiResponse<{ items: ShipmentRow[] }>>(
        "/admin/shipments"
      );
      setShipments(res.data?.items ?? []);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load shipments"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadShipments();
  }, [loadShipments]);

  async function handleCreateShipment(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest("/admin/shipments", {
        method: "POST",
        body: JSON.stringify({ orderId: orderIdInput.trim() }),
      });
      setOrderIdInput("");
      await loadShipments();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Create shipment failed"
      );
    }
  }

  async function handleAction(shipmentId: string, actionPath: string) {
    setError(null);
    try {
      await apiRequest(`/admin/shipments/${shipmentId}/${actionPath}`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      await loadShipments();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Action failed");
    }
  }

  return (
    <AdminShell title="Shiprocket Shipments">
      <div className="space-y-5">

        <form
          onSubmit={handleCreateShipment}
          className={`${adminFormCardClass} flex flex-wrap items-end gap-3`}
        >
          <div className="min-w-[260px] flex-1">
            <label className={adminFormLabelClass}>Order ID (UUID) *</label>
            <input
              type="text"
              required
              placeholder="Paste order UUID to ship via Shiprocket"
              value={orderIdInput}
              onChange={(e) => setOrderIdInput(e.target.value)}
              className={`${adminInputClass} font-mono`}
            />
          </div>
          <button
            type="submit"
            className={adminPrimaryButtonClass}
          >
            Create Shiprocket Shipment
          </button>
        </form>

        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <p className="p-5 text-sm text-slate-500">Loading shipments...</p>
          ) : shipments.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No shipments created yet.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5">Order #</th>
                  <th className="p-3.5">Carrier</th>
                  <th className="p-3.5">AWB</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {shipments.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-mono font-semibold text-slate-900">
                      {s.order.orderNumber}
                    </td>
                    <td className="p-3.5 text-xs text-slate-700">{s.carrier}</td>
                    <td className="p-3.5 font-mono text-xs text-slate-600">
                      {s.awbCode ?? "Not assigned"}
                    </td>
                    <td className="p-3.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {s.status}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {!s.awbCode && (
                          <button
                            type="button"
                            onClick={() => handleAction(s.id, "assign-awb")}
                            className="rounded border border-slate-300 px-2 py-1 text-xs"
                          >
                            Assign AWB
                          </button>
                        )}
                        {!s.labelUrl ? (
                          <button
                            type="button"
                            onClick={() => handleAction(s.id, "label")}
                            className="rounded border border-slate-300 px-2 py-1 text-xs"
                          >
                            Label
                          </button>
                        ) : (
                          <a
                            href={s.labelUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded border border-teal-200 bg-teal-50 px-2 py-1 text-xs text-teal-800"
                          >
                            Print Label
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => handleAction(s.id, "pickup")}
                          className="rounded border border-slate-300 px-2 py-1 text-xs"
                        >
                          Pickup
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAction(s.id, "sync-tracking")}
                          className="rounded border border-slate-300 px-2 py-1 text-xs"
                        >
                          Track
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAction(s.id, "cancel")}
                          className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                        >
                          Cancel
                        </button>
                      </div>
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
