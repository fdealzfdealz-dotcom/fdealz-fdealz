"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Container } from "@/components";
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
    <main className="min-h-screen bg-slate-50 p-6">
      <Container className="max-w-6xl space-y-5">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <Link href="/admin" className="text-xs text-slate-500 hover:underline">
            ← Back to Admin Portal
          </Link>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Shiprocket Shipments
          </h1>
        </div>

        <form
          onSubmit={handleCreateShipment}
          className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
        >
          <input
            type="text"
            required
            placeholder="Order UUID to ship via Shiprocket..."
            value={orderIdInput}
            onChange={(e) => setOrderIdInput(e.target.value)}
            className="min-w-[260px] flex-1 rounded border border-slate-300 px-3 py-2 text-sm font-mono"
          />
          <button
            type="submit"
            className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white"
          >
            Create Shiprocket Shipment
          </button>
        </form>

        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          {loading ? (
            <p className="text-sm text-slate-500">Loading shipments...</p>
          ) : shipments.length === 0 ? (
            <p className="text-sm text-slate-500">No shipments created yet.</p>
          ) : (
            shipments.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-4 text-sm"
              >
                <div>
                  <p className="font-mono font-semibold text-slate-900">
                    {s.order.orderNumber} · {s.carrier}
                  </p>
                  <p className="text-xs text-slate-500">
                    Status: {s.status} · AWB: {s.awbCode ?? "Not assigned"}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {!s.awbCode && (
                    <button
                      type="button"
                      onClick={() => handleAction(s.id, "assign-awb")}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs"
                    >
                      Assign Courier & AWB
                    </button>
                  )}
                  {!s.labelUrl ? (
                    <button
                      type="button"
                      onClick={() => handleAction(s.id, "label")}
                      className="rounded border border-slate-300 px-2.5 py-1 text-xs"
                    >
                      Generate Label
                    </button>
                  ) : (
                    <a
                      href={s.labelUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="rounded border border-blue-200 px-2.5 py-1 text-xs text-blue-600"
                    >
                      Print Label
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={() => handleAction(s.id, "pickup")}
                    className="rounded border border-slate-300 px-2.5 py-1 text-xs"
                  >
                    Request Pickup
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(s.id, "sync-tracking")}
                    className="rounded border border-slate-300 px-2.5 py-1 text-xs"
                  >
                    Track Order
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAction(s.id, "cancel")}
                    className="rounded border border-red-200 px-2.5 py-1 text-xs text-red-600"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Container>
    </main>
  );
}
