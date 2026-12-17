"use client";

import { useEffect, useState } from "react";
import { EyeIcon } from "@/components/admin/AdminActionIcons";
import {
  AdminNotice,
  AdminTable,
  StatusPill,
  statusLabel,
} from "@/components/admin/AdminList";
import {
  AdminOrderDetail,
  customerEmail,
  type AdminOrder,
} from "@/components/admin/AdminOrderDetail";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  adminFormLabelClass,
  adminIconButtonClass,
  adminInputClass,
} from "@/components/admin/formStyles";
import { useAdminList } from "@/components/admin/useAdminList";
import { apiRequest } from "@/services";
import { formatINR } from "@/utils";
import { formatDate } from "@/utils/format";
import { isCashOnDelivery, paymentSummary } from "@/utils/order";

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

/** The stages an order can move to; cancelling has its own button. */
const NEXT_STATUSES: Record<string, string[]> = {
  PENDING: ["CONFIRMED"],
  CONFIRMED: ["PROCESSING"],
  PROCESSING: ["PACKED"],
  PACKED: ["SHIPPED"],
  SHIPPED: ["OUT_FOR_DELIVERY", "DELIVERED"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
};

const CANCELLABLE = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED"];

export default function AdminOrdersPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<AdminOrder | null>(null);
  const [reason, setReason] = useState("");

  const list = useAdminList<AdminOrder>("/admin/orders", { search, status });

  // /admin/orders?status=PENDING opens the list filtered
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("status");
    if (wanted && ORDER_STATUSES.includes(wanted)) setStatus(wanted);
  }, []);

  const open = list.items.find((order) => order.id === openId);

  function updateStatus(order: AdminOrder, next: string) {
    void list.act(
      () =>
        apiRequest(`/admin/orders/${order.id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status: next }),
        }),
      `${order.orderNumber} is now ${statusLabel(next).toLowerCase()}.`
    );
  }

  function handleCancel() {
    if (!cancelling) return;
    const order = cancelling;
    setCancelling(null);
    const paidOnline =
      ["CAPTURED", "PARTIALLY_REFUNDED"].includes(order.paymentStatus) &&
      !isCashOnDelivery(order);
    void list.act(
      () =>
        apiRequest(`/admin/orders/${order.id}/cancel`, {
          method: "POST",
          body: JSON.stringify({ reason: reason.trim() }),
        }),
      `${order.orderNumber} is cancelled and its stock is available again.${
        paidOnline
          ? " The customer already paid: send the money back from Payments & Refunds."
          : ""
      }`
    );
  }

  const renderActions = (order: AdminOrder) => {
    const next = NEXT_STATUSES[order.status] ?? [];
    return (
      <>
        {next.map((to) => (
          <button
            key={to}
            type="button"
            disabled={list.busy}
            onClick={() => updateStatus(order, to)}
            className="whitespace-nowrap rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100 disabled:opacity-50"
          >
            Mark {statusLabel(to).toLowerCase()}
          </button>
        ))}
        {CANCELLABLE.includes(order.status) && (
          <button
            type="button"
            disabled={list.busy}
            onClick={() => {
              setReason("");
              setCancelling(order);
            }}
            className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            Cancel
          </button>
        )}
      </>
    );
  };

  return (
    <AdminShell
      title="Order Management"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search by order number, customer name, email or phone..."
      headerFilter={
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-teal-600 focus:border-teal-700 focus:outline-none"
        >
          <option value="">All Statuses</option>
          {ORDER_STATUSES.map((s) => (
            <option key={s} value={s}>
              {statusLabel(s)}
            </option>
          ))}
        </select>
      }
    >
      <div className="space-y-5">
        <AdminNotice error={list.error} notice={list.notice} />

        {open && (
          <AdminOrderDetail
            key={open.id}
            order={open}
            busy={list.busy}
            actions={renderActions(open)}
            onShip={(courier) =>
              list.act(
                () =>
                  apiRequest(`/admin/orders/${open.id}/fulfillment`, {
                    method: "POST",
                    body: JSON.stringify({ ...courier, status: "IN_TRANSIT" }),
                  }),
                `${open.orderNumber} is shipped. The customer can see the tracking number.`
              )
            }
            onClose={() => setOpenId(null)}
          />
        )}

        <AdminTable
          columns={["Order", "Customer", "Payment", "Total", "Status", "Actions"]}
          loading={list.loading}
          isEmpty={list.items.length === 0}
          emptyText="No orders found."
          pagination={list.pagination}
          onPage={list.setPage}
        >
          {list.items.map((order) => (
            <tr key={order.id} className="hover:bg-slate-50/70">
              <td className="p-3.5">
                <span className="whitespace-nowrap font-mono font-semibold text-slate-900">
                  {order.orderNumber}
                </span>
                <span className="block text-xs text-slate-500">
                  {formatDate(order.placedAt)}
                </span>
              </td>
              <td className="p-3.5 text-xs text-slate-600">
                <span className="block font-semibold text-slate-800">
                  {order.shippingAddressSnapshot.fullName}
                  {order.user?.customerProfile?.customerNumber &&
                    ` · ${order.user.customerProfile.customerNumber}`}
                </span>
                {customerEmail(order)}
              </td>
              <td className="p-3.5 text-xs text-slate-700">
                {paymentSummary(order)}
              </td>
              <td className="min-w-[200px] p-3.5 text-xs tabular-nums">
                <div className="space-y-0.5 text-[11px] text-slate-600">
                  <div className="flex items-center justify-between gap-3">
                    <span>Amount</span>
                    <span className="font-medium text-slate-800">
                      {formatINR(order.subtotal)}
                    </span>
                  </div>
                  {order.couponCode && (
                    <div className="flex items-center justify-between gap-3">
                      <span>Coupon</span>
                      <span className="rounded bg-teal-50 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-teal-800">
                        {order.couponCode}
                      </span>
                    </div>
                  )}
                  {Number(order.discountTotal) > 0 && (
                    <div className="flex items-center justify-between gap-3 text-emerald-700">
                      <span>Discount</span>
                      <span className="font-medium">
                        −{formatINR(order.discountTotal)}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3">
                    <span>Delivery</span>
                    <span className="font-medium text-slate-800">
                      {Number(order.shippingTotal) === 0
                        ? "Free"
                        : formatINR(order.shippingTotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <span>GST</span>
                    <span className="font-medium text-slate-800">
                      {formatINR(order.taxTotal)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-slate-200 pt-1 text-xs font-bold text-slate-900">
                    <span>Total</span>
                    <span>{formatINR(order.grandTotal)}</span>
                  </div>
                </div>
              </td>
              <td className="p-3.5">
                <StatusPill status={order.status} />
              </td>
              <td className="p-3.5">
                <div className="flex flex-wrap items-center justify-end gap-1.5">
                  {renderActions(order)}
                  <button
                    type="button"
                    title="View details"
                    aria-label={`View ${order.orderNumber}`}
                    onClick={() => {
                      setOpenId(order.id);
                      window.scrollTo({ top: 0, behavior: "smooth" });
                    }}
                    className={adminIconButtonClass}
                  >
                    <EyeIcon />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </AdminTable>
      </div>

      <ConfirmDialog
        open={cancelling !== null}
        title={`Cancel ${cancelling?.orderNumber}?`}
        description="The stock becomes available again and the customer is told. This can't be undone."
        confirmLabel="Cancel Order"
        onConfirm={handleCancel}
        onCancel={() => setCancelling(null)}
      >
        <label className="block">
          <span className={adminFormLabelClass}>Reason *</span>
          <input
            type="text"
            required
            minLength={3}
            maxLength={500}
            placeholder="e.g. Customer asked to cancel"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className={adminInputClass}
          />
        </label>
      </ConfirmDialog>
    </AdminShell>
  );
}
