import Link from "next/link";
import { useState, type FormEvent, type ReactNode } from "react";
import { OrderReceipt } from "@/components/orders/OrderReceipt";
import type { OrderDetail } from "@/types/order";
import { formatINR } from "@/utils";
import { addressLine } from "@/utils/address";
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
  guestPhone?: string | null;
  user: {
    id?: string;
    email: string;
    firstName?: string | null;
    lastName?: string | null;
    phone?: string | null;
    customerProfile: { customerNumber: string | null } | null;
  } | null;
  statusHistory: Array<{
    id: string;
    fromStatus?: string | null;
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
  status?: string;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function openPrintableInvoice(order: AdminOrder) {
  const win = window.open("", "_blank", "width=900,height=750");
  if (!win) return;
  const ship = order.shippingAddressSnapshot;
  const bill = order.billingAddressSnapshot ?? ship;
  const rowsHtml = order.items
    .map(
      (item, idx) => `
      <tr>
        <td>${idx + 1}</td>
        <td><strong>${escapeHtml(item.productName)}</strong>${
          item.variantName ? `<br/><small>${escapeHtml(item.variantName)}</small>` : ""
        }<br/><small>SKU: ${escapeHtml(item.sku)}</small></td>
        <td style="text-align:center">${item.quantity}</td>
        <td style="text-align:right">${escapeHtml(formatINR(item.unitPrice))}</td>
        <td style="text-align:right">${escapeHtml(formatINR(item.totalPrice))}</td>
      </tr>`
    )
    .join("");

  win.document.write(`<!doctype html>
<html>
<head>
  <title>Tax Invoice INV-${escapeHtml(order.orderNumber)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 32px; font-size: 13px; }
    .top { display: flex; justify-content: space-between; border-bottom: 2px solid #0f766e; padding-bottom: 16px; margin-bottom: 20px; }
    h1 { margin: 0; color: #0f766e; font-size: 22px; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; }
    .box { border: 1px solid #e2e8f0; border-radius: 8px; padding: 12px; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    th, td { border-bottom: 1px solid #e2e8f0; padding: 10px 8px; text-align: left; vertical-align: top; }
    th { background: #f8fafc; font-size: 11px; text-transform: uppercase; color: #475569; }
    .totals { width: 320px; margin-left: auto; }
    .totals div { display: flex; justify-content: space-between; padding: 4px 0; }
    .totals .grand { border-top: 2px solid #0f172a; font-weight: 700; font-size: 15px; padding-top: 8px; margin-top: 6px; }
    .no-print { margin-bottom: 16px; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print">
    <button onclick="window.print()" style="background:#0f766e;color:#fff;border:none;padding:8px 16px;border-radius:6px;cursor:pointer;font-weight:600;">Print / Save PDF</button>
  </div>
  <div class="top">
    <div>
      <h1>FDealz — Tax Invoice</h1>
      <p style="margin:4px 0 0;color:#475569;">Precision Electrical Components &amp; Hardware · GST Invoice</p>
    </div>
    <div style="text-align:right">
      <div><strong>Invoice #:</strong> INV-${escapeHtml(order.orderNumber)}</div>
      <div><strong>Order #:</strong> ${escapeHtml(order.orderNumber)}</div>
      <div><strong>Date:</strong> ${escapeHtml(formatDate(order.placedAt))}</div>
      <div><strong>Payment:</strong> ${escapeHtml(order.paymentStatus)}</div>
    </div>
  </div>
  <div class="grid">
    <div class="box">
      <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;">Billing Address</div>
      <p style="margin:6px 0 2px;font-weight:600;">${escapeHtml(bill.fullName)}</p>
      <p style="margin:0;color:#334155;">${escapeHtml(addressLine(bill))}</p>
      <p style="margin:4px 0 0;color:#334155;">${escapeHtml([bill.mobile, bill.email].filter(Boolean).join(" · "))}</p>
    </div>
    <div class="box">
      <div style="font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;">Shipping Address</div>
      <p style="margin:6px 0 2px;font-weight:600;">${escapeHtml(ship.fullName)}</p>
      <p style="margin:0;color:#334155;">${escapeHtml(addressLine(ship))}</p>
      <p style="margin:4px 0 0;color:#334155;">${escapeHtml([ship.mobile, ship.email].filter(Boolean).join(" · "))}</p>
    </div>
  </div>
  <table>
    <thead>
      <tr><th>#</th><th>Product</th><th style="text-align:center">Qty</th><th style="text-align:right">Unit Price</th><th style="text-align:right">Total</th></tr>
    </thead>
    <tbody>${rowsHtml}</tbody>
  </table>
  <div class="totals">
    <div><span>Subtotal</span><span>${escapeHtml(formatINR(order.subtotal))}</span></div>
    ${Number(order.discountTotal) > 0 ? `<div><span>Discount${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ""}</span><span>-${escapeHtml(formatINR(order.discountTotal))}</span></div>` : ""}
    <div><span>Shipping</span><span>${Number(order.shippingTotal) === 0 ? "Free" : escapeHtml(formatINR(order.shippingTotal))}</span></div>
    <div><span>GST / Tax</span><span>${escapeHtml(formatINR(order.taxTotal))}</span></div>
    <div class="grand"><span>Grand Total</span><span>${escapeHtml(formatINR(order.grandTotal))}</span></div>
  </div>
</body>
</html>`);
  win.document.close();
}

function openShippingLabel(order: AdminOrder) {
  const win = window.open("", "_blank", "width=650,height=700");
  if (!win) return;
  const ship = order.shippingAddressSnapshot;
  const latestShipment = order.shipments?.[0];
  const isCod = order.payments?.some((p) => p.provider === "COD");
  const totalQty = order.items.reduce((s, i) => s + i.quantity, 0);

  win.document.write(`<!doctype html>
<html>
<head>
  <title>Shipping Label - ${escapeHtml(order.orderNumber)}</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; color: #0f172a; margin: 24px; }
    .label { border: 2px solid #0f172a; max-width: 460px; padding: 18px; }
    .row { display: flex; justify-content: space-between; align-items: center; border-bottom: 1.5px solid #0f172a; padding-bottom: 10px; margin-bottom: 12px; }
    .badge { border: 1.5px solid #0f172a; padding: 4px 10px; font-weight: 800; font-size: 13px; }
    .section { border-bottom: 1px dashed #94a3b8; padding-bottom: 10px; margin-bottom: 10px; font-size: 13px; }
    .no-print { margin-bottom: 14px; }
    @media print { .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="no-print">
    <button onclick="window.print()" style="background:#0f766e;color:#fff;border:none;padding:8px 16px;border-radius:6px;cursor:pointer;font-weight:600;">Print Shipping Label</button>
  </div>
  <div class="label">
    <div class="row">
      <div>
        <div style="font-size:18px;font-weight:800;">FDEALZ</div>
        <div style="font-size:11px;color:#475569;">ORDER #${escapeHtml(order.orderNumber)}</div>
      </div>
      <div class="badge">${isCod ? `COD · ${escapeHtml(formatINR(order.grandTotal))}` : "PREPAID"}</div>
    </div>
    <div class="section">
      <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#64748b;">Deliver To</div>
      <div style="font-size:15px;font-weight:700;margin-top:4px;">${escapeHtml(ship.fullName)}</div>
      <div style="margin-top:2px;line-height:1.4;">${escapeHtml(addressLine(ship))}</div>
      <div style="margin-top:4px;font-weight:600;">Phone: ${escapeHtml(ship.mobile || "N/A")}</div>
    </div>
    <div class="section">
      <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#64748b;">Courier &amp; Tracking</div>
      <div style="margin-top:4px;"><strong>Carrier:</strong> ${escapeHtml(latestShipment?.carrier ?? "Self / Unassigned")}</div>
      <div><strong>AWB / Tracking:</strong> ${escapeHtml(latestShipment?.trackingNumber ?? latestShipment?.awbCode ?? "Pending")}</div>
    </div>
    <div style="font-size:12px;">
      <strong>Contents (${totalQty} items):</strong>
      ${order.items.map((i) => `${escapeHtml(i.productName)} (${escapeHtml(i.sku)}) ×${i.quantity}`).join(", ")}
    </div>
  </div>
</body>
</html>`);
  win.document.close();
}

/** Everything the store needs to pack, ship, refund, annotate and notify on an order. */
export function AdminOrderDetail({
  order,
  busy,
  actions,
  onShip,
  onSaveNotes,
  onNotify,
  onRefund,
  onClose,
}: {
  order: AdminOrder;
  busy: boolean;
  actions: ReactNode;
  onShip: (courier: Courier) => Promise<boolean>;
  onSaveNotes: (notes: string) => Promise<boolean>;
  onNotify: (message?: string) => Promise<boolean>;
  onRefund: (
    paymentId: string,
    amount: number,
    reason: string
  ) => Promise<boolean>;
  onClose: () => void;
}) {
  const [carrier, setCarrier] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [trackingUrl, setTrackingUrl] = useState("");
  const [shipmentStatus, setShipmentStatus] = useState("IN_TRANSIT");

  const [notes, setNotes] = useState(order.notes ?? "");
  const [notifyMessage, setNotifyMessage] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");

  const shipments = order.shipments ?? [];
  const canAddShipment = !["CANCELLED", "REFUNDED"].includes(order.status);

  const billing = order.billingAddressSnapshot ?? order.shippingAddressSnapshot;

  const refundablePayment = order.payments?.find(
    (p) =>
      p.id &&
      p.provider !== "COD" &&
      ["CAPTURED", "PARTIALLY_REFUNDED"].includes(p.status)
  );
  const alreadyRefunded = (refundablePayment?.refunds ?? []).reduce(
    (s, r) => s + Number(r.amount || 0),
    0
  );
  const maxRefundable = refundablePayment
    ? Math.max(
        0,
        Number(refundablePayment.amount ?? order.grandTotal) - alreadyRefunded
      )
    : 0;

  // Build unified chronological activity timeline
  const timeline: Array<{
    id: string;
    title: string;
    detail?: string | null;
    timestamp: string;
    tone: string;
  }> = [
    ...order.statusHistory.map((h) => ({
      id: `status-${h.id}`,
      title: `Status: ${statusLabel(h.toStatus)}`,
      detail: h.comment,
      timestamp: h.createdAt,
      tone: "bg-teal-600",
    })),
    ...shipments.flatMap((s) =>
      (s.trackingEvents ?? []).map((ev) => ({
        id: `track-${ev.id}`,
        title: `Shipment (${s.carrier}): ${statusLabel(ev.status)}`,
        detail: [ev.location, ev.description].filter(Boolean).join(" — "),
        timestamp: ev.occurredAt,
        tone: "bg-indigo-600",
      }))
    ),
    ...(order.payments ?? []).flatMap((p) =>
      (p.refunds ?? []).map((r) => ({
        id: `refund-${r.id}`,
        title: `Refund ${formatINR(r.amount)} (${statusLabel(r.status)})`,
        detail: r.reason,
        timestamp: r.processedAt ?? r.createdAt,
        tone: "bg-amber-600",
      }))
    ),
    ...(order.returnRequests ?? []).map((ret) => ({
      id: `ret-${ret.id}`,
      title: `Return ${ret.returnNumber}: ${statusLabel(ret.status)}`,
      detail: ret.reason,
      timestamp: ret.requestedAt ?? order.placedAt,
      tone: "bg-rose-600",
    })),
  ].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  async function handleShip(e: FormEvent) {
    e.preventDefault();
    const ok = await onShip({
      carrier,
      trackingNumber,
      status: shipmentStatus,
      ...(trackingUrl && { trackingUrl }),
    });
    if (ok) {
      setCarrier("");
      setTrackingNumber("");
      setTrackingUrl("");
    }
  }

  async function handleNotesSubmit(e: FormEvent) {
    e.preventDefault();
    await onSaveNotes(notes);
  }

  async function handleNotifySubmit(e: FormEvent) {
    e.preventDefault();
    const ok = await onNotify(notifyMessage.trim() || undefined);
    if (ok) setNotifyMessage("");
  }

  async function handleRefundSubmit(e: FormEvent) {
    e.preventDefault();
    if (!refundablePayment?.id) return;
    const amt = Number(refundAmount || maxRefundable);
    if (!amt || amt <= 0) return;
    const ok = await onRefund(
      refundablePayment.id,
      amt,
      refundReason.trim() || "Admin initiated refund"
    );
    if (ok) {
      setRefundAmount("");
      setRefundReason("");
    }
  }

  return (
    <section
      aria-label={`Order ${order.orderNumber}`}
      className="space-y-5 rounded-2xl border border-teal-200 bg-slate-50 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold text-slate-900">
              {order.orderNumber}
            </h2>
            <StatusPill status={order.status} />
            <StatusPill status={order.paymentStatus} />
          </div>
          <p className="text-xs text-slate-600">
            {formatDate(order.placedAt)} · {customerEmail(order)}
            {order.user?.phone || order.guestPhone
              ? ` · ${order.user?.phone ?? order.guestPhone}`
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openPrintableInvoice(order)}
            className={adminSecondaryButtonClass}
          >
            Download Invoice
          </button>
          <button
            type="button"
            onClick={() => openShippingLabel(order)}
            className={adminSecondaryButtonClass}
          >
            Print Shipping Label
          </button>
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

      {/* Billing Address & Payment Details + Refunds */}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="card p-5 text-sm">
          <h3 className="text-base font-bold text-slate-900">
            Billing Address
          </h3>
          <p className="mt-2 font-semibold text-slate-900">
            {billing.fullName}
          </p>
          <p className="mt-1 break-words leading-relaxed text-slate-600">
            {addressLine(billing)}
          </p>
          <p className="mt-1 text-slate-600">
            {[billing.mobile, billing.email].filter(Boolean).join(" · ")}
          </p>
        </div>

        <div className="card p-5 text-sm">
          <h3 className="text-base font-bold text-slate-900">
            Payment &amp; Gateway Details
          </h3>
          {order.payments.length === 0 ? (
            <p className="mt-2 text-slate-500">No payment records.</p>
          ) : (
            <div className="mt-2 space-y-3">
              {order.payments.map((p, idx) => (
                <div
                  key={p.id ?? idx}
                  className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">
                      {p.provider} {p.method ? `(${p.method})` : ""}
                    </span>
                    <StatusPill status={p.status} />
                  </div>
                  {p.amount && (
                    <p className="mt-1 text-slate-700">
                      Amount: <strong>{formatINR(p.amount)}</strong>
                      {p.paidAt ? ` · Paid ${formatDate(p.paidAt)}` : ""}
                    </p>
                  )}
                  {(p.providerPaymentId || p.providerOrderId) && (
                    <p className="mt-1 break-all font-mono text-[11px] text-slate-500">
                      Txn: {p.providerPaymentId ?? p.providerOrderId}
                    </p>
                  )}
                  {(p.refunds ?? []).length > 0 && (
                    <div className="mt-2 border-t border-slate-200 pt-2">
                      <p className="font-semibold text-amber-800">Refunds:</p>
                      {(p.refunds ?? []).map((r) => (
                        <p key={r.id} className="text-slate-700">
                          {formatINR(r.amount)} · {statusLabel(r.status)}
                          {r.reason ? ` — ${r.reason}` : ""}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {refundablePayment && maxRefundable > 0 && (
            <form
              onSubmit={handleRefundSubmit}
              className="mt-4 space-y-2 border-t border-slate-100 pt-3"
            >
              <p className="text-xs font-semibold text-slate-800">
                Initiate Full or Partial Refund (Max {formatINR(maxRefundable)})
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max={maxRefundable}
                  placeholder={`Amount (max ${maxRefundable.toFixed(2)})`}
                  value={refundAmount}
                  onChange={(e) => setRefundAmount(e.target.value)}
                  className={adminInputClass}
                />
                <input
                  type="text"
                  placeholder="Refund reason (optional)"
                  value={refundReason}
                  onChange={(e) => setRefundReason(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <button
                type="submit"
                disabled={busy}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
              >
                Process Refund
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Courier & Returns */}
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <div className="card p-5 text-sm">
          <h3 className="text-base font-bold text-slate-900">
            Courier &amp; Tracking
          </h3>
          {shipments.map((shipment) => (
            <div
              key={shipment.id}
              className="mt-2 rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs text-slate-700"
            >
              <span className="font-semibold text-slate-900">
                {shipment.carrier}
              </span>{" "}
              ·{" "}
              <span className="font-mono">
                {shipment.trackingNumber ?? shipment.awbCode ?? "No tracking"}
              </span>{" "}
              · <StatusPill status={shipment.status} />
              {shipment.trackingUrl && (
                <a
                  href={shipment.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="ml-2 text-teal-700 underline"
                >
                  Track
                </a>
              )}
            </div>
          ))}
          {canAddShipment && (
            <form onSubmit={handleShip} className="mt-3 space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  <span className={adminFormLabelClass}>Courier Partner *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    placeholder="e.g. DTDC / BlueDart"
                    value={carrier}
                    onChange={(e) => setCarrier(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Tracking ID *</span>
                  <input
                    type="text"
                    required
                    minLength={2}
                    value={trackingNumber}
                    onChange={(e) => setTrackingNumber(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Shipment Status</span>
                  <select
                    value={shipmentStatus}
                    onChange={(e) => setShipmentStatus(e.target.value)}
                    className={adminInputClass}
                  >
                    <option value="LABEL_CREATED">Label Created</option>
                    <option value="PICKUP_SCHEDULED">Pickup Scheduled</option>
                    <option value="IN_TRANSIT">In Transit (Shipped)</option>
                    <option value="OUT_FOR_DELIVERY">Out for Delivery</option>
                    <option value="DELIVERED">Delivered</option>
                  </select>
                </label>
                <label>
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
                Save Courier &amp; Tracking
              </button>
            </form>
          )}
        </div>

        {/* Returns & Exchanges + Customer Notification + Internal Admin Notes */}
        <div className="space-y-5">
          <div className="card p-5 text-sm">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Returns &amp; Exchanges
              </h3>
              <Link
                href="/admin/returns"
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                Manage in Returns →
              </Link>
            </div>
            {(order.returnRequests ?? []).length === 0 ? (
              <p className="mt-2 text-xs text-slate-500">
                No return or exchange requests for this order.
              </p>
            ) : (
              <div className="mt-2 space-y-2">
                {(order.returnRequests ?? []).map((ret) => (
                  <div
                    key={ret.id}
                    className="rounded-lg border border-slate-100 bg-slate-50 p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-slate-900">
                        {ret.returnNumber}
                      </span>
                      <StatusPill status={ret.status} />
                    </div>
                    {ret.reason && (
                      <p className="mt-1 text-slate-600">{ret.reason}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="card p-5 text-sm">
            <h3 className="text-base font-bold text-slate-900">
              Internal Admin Notes
            </h3>
            <form onSubmit={handleNotesSubmit} className="mt-2 space-y-2">
              <textarea
                rows={2}
                placeholder="Private notes for admin team (not visible to customer)..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className={adminInputClass}
              />
              <button
                type="submit"
                disabled={busy}
                className={adminSecondaryButtonClass}
              >
                Save Notes
              </button>
            </form>
          </div>

          <div className="card p-5 text-sm">
            <h3 className="text-base font-bold text-slate-900">
              Send Status Notification
            </h3>
            <form onSubmit={handleNotifySubmit} className="mt-2 flex gap-2">
              <input
                type="text"
                placeholder="Optional note to customer..."
                value={notifyMessage}
                onChange={(e) => setNotifyMessage(e.target.value)}
                className={adminInputClass}
              />
              <button
                type="submit"
                disabled={busy}
                className={adminPrimaryButtonClass}
              >
                Notify
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Complete Order Activity Timeline */}
      <div className="card p-5 text-sm">
        <h3 className="text-base font-bold text-slate-900">
          Order Activity Timeline
        </h3>
        <ol className="mt-4 space-y-3 border-l-2 border-slate-200 pl-4">
          {timeline.map((entry) => (
            <li key={entry.id} className="relative">
              <span
                className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full ${entry.tone}`}
              />
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold text-slate-900">
                  {entry.title}
                </span>
                <span className="text-xs text-slate-500">
                  {formatDate(entry.timestamp)}
                </span>
              </div>
              {entry.detail && (
                <p className="mt-0.5 text-xs text-slate-600">{entry.detail}</p>
              )}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
