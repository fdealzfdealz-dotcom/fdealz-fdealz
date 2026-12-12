import { useState, type FormEvent, type ReactNode } from "react";
import { OrderReceipt } from "@/components/orders/OrderReceipt";
import type { OrderDetail } from "@/types/order";
import { formatDate } from "@/utils/format";
import { StatusPill, statusLabel } from "./AdminList";
import {
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "./formStyles";

export interface AdminOrder extends OrderDetail {
  guestEmail: string | null;
  user: {
    email: string;
    customerProfile: { customerNumber: string | null } | null;
  } | null;
  statusHistory: Array<{
    id: string;
    toStatus: string;
    comment: string | null;
    createdAt: string;
  }>;
}

export function customerEmail(order: AdminOrder): string {
  return order.user?.email ?? order.guestEmail ?? "Guest";
}

interface Courier {
  carrier: string;
  trackingNumber: string;
  trackingUrl?: string;
}

/** Everything the store needs to pack, ship and answer questions on an order. */
export function AdminOrderDetail({
  order,
  busy,
  actions,
  onShip,
  onClose,
}: {
  order: AdminOrder;
  busy: boolean;
  actions: ReactNode;
  /** Resolves to false when the server refuses. */
  onShip: (courier: Courier) => Promise<boolean>;
  onClose: () => void;
}) {
  const [carrier, setCarrier] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");

  const shipments = order.shipments ?? [];
  const canShip =
    order.status === "PACKED" ||
    (order.status === "SHIPPED" && shipments.length === 0);

  async function handleShip(e: FormEvent) {
    e.preventDefault();
    await onShip({
      carrier,
      trackingNumber,
      ...(trackingUrl && { trackingUrl }),
    });
  }

  return (
    <section
      aria-label={`Order ${order.orderNumber}`}
      className="space-y-5 rounded-2xl border border-teal-200 bg-slate-50 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              {order.orderNumber}
            </h2>
            <StatusPill status={order.status} />
          </div>
          <p className="text-xs text-slate-600">
            {formatDate(order.placedAt)} · {customerEmail(order)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          <button
            type="button"
            onClick={onClose}
            className={adminSecondaryButtonClass}
          >
            Close
          </button>
        </div>
      </div>

      <OrderReceipt order={order} showSku />

      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="card p-5 text-sm">
          <h3 className="text-base font-bold text-slate-900">Courier</h3>
          {shipments.map((shipment) => (
            <p key={shipment.id} className="mt-2 break-all text-slate-700">
              {shipment.carrier} ·{" "}
              {shipment.trackingNumber ?? shipment.awbCode ?? "No tracking number"}{" "}
              · {statusLabel(shipment.status)}
            </p>
          ))}
          {canShip ? (
            <form onSubmit={handleShip} className="mt-3 space-y-3">
              <p className="text-xs text-slate-600">
                Handed the parcel to a courier yourself? Enter the tracking
                number here and the customer will see it. To book through
                Shiprocket, use the Shipments page instead.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  <span className={adminFormLabelClass}>Courier Name *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    placeholder="e.g. DTDC"
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Tracking Number *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
                <label className="sm:col-span-2">
                  <span className={adminFormLabelClass}>Tracking Link</span>
                  <input
                    type="url"
                    placeholder="https://..."
                    value={trackingUrl}
                    onChange={(e) => setTrackingUrl(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
              </div>
              <button
                type="submit"
                disabled={busy}
                className={adminPrimaryButtonClass}
              >
                Save &amp; Mark Shipped
              </button>
            </form>
          ) : (
            shipments.length === 0 && (
              <p className="mt-2 text-slate-600">
                {["CANCELLED", "REFUNDED", "DELIVERED"].includes(order.status)
                  ? "No courier details were saved."
                  : "Mark the order as packed to add courier details."}
              </p>
            )
          )}
        </div>

        <div className="card p-5 text-sm">
          <h3 className="text-base font-bold text-slate-900">History</h3>
          <ol className="mt-3 space-y-2">
            {order.statusHistory.map((entry) => (
              <li key={entry.id} className="flex justify-between gap-4">
                <span className="min-w-0 break-words text-slate-700">
                  <span className="font-semibold text-slate-900">
                    {statusLabel(entry.toStatus)}
                  </span>
                  {entry.comment && ` · ${entry.comment}`}
                </span>
                <span className="flex-shrink-0 text-xs text-slate-500">
                  {formatDate(entry.createdAt)}
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
