"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AdminNotice,
  AdminTable,
  StatusPill,
  statusLabel,
} from "@/components/admin/AdminList";
import type { AdminOrder } from "@/components/admin/AdminOrderDetail";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSelectClass,
} from "@/components/admin/formStyles";
import { useAdminList } from "@/components/admin/useAdminList";
import { apiRequest } from "@/services";
import type { ApiResponse } from "@/types";
import { needsPayment } from "@/utils/order";

interface ShipmentRow {
  id: string;
  carrier: string;
  awbCode: string | null;
  trackingNumber: string | null;
  shiprocketShipmentId: string | null;
  labelUrl: string | null;
  status: string;
  order: { id: string; orderNumber: string; status: string };
}

const OPEN_STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED"];

/** Parcel details Shiprocket needs to quote and book a courier. */
const PARCEL_FIELDS = [
  { key: "weightKg", label: "Weight (kg)", initial: "0.5" },
  { key: "lengthCm", label: "Length (cm)", initial: "20" },
  { key: "breadthCm", label: "Breadth (cm)", initial: "15" },
  { key: "heightCm", label: "Height (cm)", initial: "10" },
];

const smallButton =
  "whitespace-nowrap rounded-lg border border-slate-300 px-2.5 py-1 text-xs hover:bg-slate-50 disabled:opacity-50";

export default function AdminShipmentsPage() {
  const list = useAdminList<ShipmentRow>("/admin/shipments");
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [orderId, setOrderId] = useState("");
  const [parcel, setParcel] = useState<Record<string, string>>(
    Object.fromEntries(PARCEL_FIELDS.map((f) => [f.key, f.initial]))
  );
  const [cancelling, setCancelling] = useState<ShipmentRow | null>(null);

  // Orders that still need a courier; shipping one takes it off this list
  useEffect(() => {
    Promise.all(
      OPEN_STATUSES.map((status) =>
        apiRequest<ApiResponse<{ items: AdminOrder[] }>>(
          `/admin/orders?limit=100&status=${status}`
        )
      )
    )
      .then((pages) =>
        setOrders(
          pages
            .flatMap((res) => res.data?.items ?? [])
            .filter(
              (order) =>
                !needsPayment(order) &&
                !order.shipments?.some((s) => s.status !== "RETURNED")
            )
        )
      )
      .catch(() => undefined);
  }, [list.items]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const created = await list.act(
      () =>
        apiRequest("/admin/shipments", {
          method: "POST",
          body: JSON.stringify({ orderId, ...parcel }),
        }),
      "Shipment created. Assign a courier next."
    );
    if (created) setOrderId("");
  }

  const runAction = (shipment: ShipmentRow, path: string, success: string) =>
    void list.act(
      () =>
        apiRequest(`/admin/shipments/${shipment.id}/${path}`, {
          method: "POST",
          body: JSON.stringify({}),
        }),
      success
    );

  return (
    <AdminShell title="Shipments">
      <div className="space-y-5">
        <form onSubmit={handleCreate} className={adminFormCardClass}>
          <h2 className="text-sm font-bold text-slate-900">
            Book a courier through Shiprocket
          </h2>
          <div className="grid items-end gap-3 sm:grid-cols-6">
            <div className="sm:col-span-2">
              <label htmlFor="ship-order" className={adminFormLabelClass}>
                Order *
              </label>
              <select
                id="ship-order"
                required
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                className={adminSelectClass}
              >
                <option value="">
                  {orders.length > 0 ? "Select order" : "No orders waiting"}
                </option>
                {orders.map((order) => (
                  <option key={order.id} value={order.id}>
                    {order.orderNumber} · {order.shippingAddressSnapshot.fullName},{" "}
                    {order.shippingAddressSnapshot.city} (
                    {statusLabel(order.status)})
                  </option>
                ))}
              </select>
            </div>
            {PARCEL_FIELDS.map(({ key, label }) => (
              <div key={key}>
                <label htmlFor={`ship-${key}`} className={adminFormLabelClass}>
                  {label} *
                </label>
                <input
                  id={`ship-${key}`}
                  type="number"
                  required
                  min="0.01"
                  step="any"
                  value={parcel[key]}
                  onChange={(e) => setParcel({ ...parcel, [key]: e.target.value })}
                  className={adminInputClass}
                />
              </div>
            ))}
          </div>
          <button
            type="submit"
            disabled={list.busy}
            className={adminPrimaryButtonClass}
          >
            Create Shipment
          </button>
        </form>

        <AdminNotice error={list.error} notice={list.notice} />

        <AdminTable
          columns={["Order", "Courier", "Tracking Number", "Status", "Actions"]}
          loading={list.loading}
          isEmpty={list.items.length === 0}
          emptyText="No shipments created yet."
          pagination={list.pagination}
          onPage={list.setPage}
        >
          {list.items.map((s) => {
            const closed = s.status === "RETURNED" || s.status === "DELIVERED";
            return (
              <tr key={s.id} className="hover:bg-slate-50/70">
                <td className="p-3.5 font-mono font-semibold text-slate-900">
                  {s.order.orderNumber}
                </td>
                <td className="p-3.5 text-xs text-slate-700">{s.carrier}</td>
                <td className="p-3.5 font-mono text-xs text-slate-600">
                  {s.trackingNumber ?? s.awbCode ?? "Not assigned"}
                </td>
                <td className="p-3.5">
                  <StatusPill
                    status={s.status}
                    label={s.status === "RETURNED" ? "Cancelled / returned" : undefined}
                  />
                </td>
                <td className="p-3.5">
                  {s.shiprocketShipmentId ? (
                    <div className="flex flex-wrap justify-end gap-1.5">
                      {!closed && !s.awbCode && (
                        <button
                          type="button"
                          disabled={list.busy}
                          onClick={() =>
                            runAction(s, "assign-awb", "Courier assigned.")
                          }
                          className={smallButton}
                        >
                          Assign Courier
                        </button>
                      )}
                      {s.labelUrl ? (
                        <a
                          href={s.labelUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs text-teal-800"
                        >
                          Print Label
                        </a>
                      ) : (
                        !closed &&
                        s.awbCode && (
                          <button
                            type="button"
                            disabled={list.busy}
                            onClick={() => runAction(s, "label", "Label is ready.")}
                            className={smallButton}
                          >
                            Create Label
                          </button>
                        )
                      )}
                      {!closed && s.awbCode && (
                        <>
                          <button
                            type="button"
                            disabled={list.busy}
                            onClick={() =>
                              runAction(s, "pickup", "Pickup requested.")
                            }
                            className={smallButton}
                          >
                            Request Pickup
                          </button>
                          <button
                            type="button"
                            disabled={list.busy}
                            onClick={() =>
                              runAction(s, "sync-tracking", "Tracking updated.")
                            }
                            className={smallButton}
                          >
                            Update Tracking
                          </button>
                        </>
                      )}
                      {!closed && (
                        <button
                          type="button"
                          disabled={list.busy}
                          onClick={() => setCancelling(s)}
                          className="rounded-lg border border-red-200 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  ) : (
                    <p className="text-right text-xs text-slate-500">
                      Added by hand
                    </p>
                  )}
                </td>
              </tr>
            );
          })}
        </AdminTable>
      </div>

      <ConfirmDialog
        open={cancelling !== null}
        title={`Cancel the shipment of ${cancelling?.order.orderNumber}?`}
        description="Only the courier booking is cancelled. The order itself stays open."
        confirmLabel="Cancel Shipment"
        onConfirm={() => {
          if (cancelling) runAction(cancelling, "cancel", "Shipment cancelled.");
          setCancelling(null);
        }}
        onCancel={() => setCancelling(null)}
      />
    </AdminShell>
  );
}
