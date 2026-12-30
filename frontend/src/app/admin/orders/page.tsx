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
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/formStyles";
import { useAdminList } from "@/components/admin/useAdminList";
import { apiRequest } from "@/services";
import type { ApiResponse } from "@/types";
import { env, formatINR } from "@/utils";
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
  "RETURN_REQUESTED",
  "RETURNED",
  "REFUND_INITIATED",
  "REFUNDED",
];

const PAYMENT_STATUSES = [
  "PENDING",
  "AUTHORIZED",
  "CAPTURED",
  "FAILED",
  "REFUNDED",
  "PARTIALLY_REFUNDED",
];

const PAYMENT_METHODS = ["RAZORPAY", "STRIPE", "COD", "BANK_TRANSFER"];

const SHIPMENT_STATUSES = [
  "PENDING",
  "LABEL_CREATED",
  "PICKUP_SCHEDULED",
  "IN_TRANSIT",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
  "FAILED",
  "RETURNED",
];

/** The stages an order can move to; cancelling has its own button. */
const NEXT_STATUSES: Record<string, string[]> = {
  PENDING: ["CONFIRMED"],
  CONFIRMED: ["PROCESSING"],
  PROCESSING: ["PACKED"],
  PACKED: ["SHIPPED"],
  SHIPPED: ["OUT_FOR_DELIVERY", "DELIVERED"],
  OUT_FOR_DELIVERY: ["DELIVERED"],
  DELIVERED: ["RETURN_REQUESTED"],
  RETURN_REQUESTED: ["RETURNED"],
  RETURNED: ["REFUND_INITIATED"],
  REFUND_INITIATED: ["REFUNDED"],
};

const CANCELLABLE = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED"];

export default function AdminOrdersPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [paymentStatus, setPaymentStatus] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [product, setProduct] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [customer, setCustomer] = useState("");
  const [minAmount, setMinAmount] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [location, setLocation] = useState("");
  const [shipmentStatus, setShipmentStatus] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);

  const [openId, setOpenId] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState<AdminOrder | null>(null);
  const [reason, setReason] = useState("");

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState("CONFIRMED");
  const [bulkComment, setBulkComment] = useState("");
  const [exporting, setExporting] = useState(false);

  const list = useAdminList<AdminOrder>("/admin/orders", {
    search,
    status,
    paymentStatus,
    paymentMethod,
    startDate: startDate ? `${startDate}T00:00:00` : "",
    endDate: endDate ? `${endDate}T23:59:59.999` : "",
    product,
    categoryId,
    customer,
    minAmount,
    maxAmount,
    location,
    shipmentStatus,
  });

  // /admin/orders?status=PENDING opens the list filtered
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get("status");
    if (wanted && ORDER_STATUSES.includes(wanted)) setStatus(wanted);
  }, []);

  useEffect(() => {
    apiRequest<ApiResponse<Array<{ id: string; name: string }>>>("/categories")
      .then((res) => {
        if (Array.isArray(res.data)) setCategories(res.data);
      })
      .catch(() => {});
  }, []);

  const open = list.items.find((order) => order.id === openId);

  function clearFilters() {
    setSearch("");
    setStatus("");
    setPaymentStatus("");
    setPaymentMethod("");
    setStartDate("");
    setEndDate("");
    setProduct("");
    setCategoryId("");
    setCustomer("");
    setMinAmount("");
    setMaxAmount("");
    setLocation("");
    setShipmentStatus("");
  }

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function toggleSelectAll() {
    const pageIds = list.items.map((o) => o.id);
    const allSelected =
      pageIds.length > 0 && pageIds.every((id) => selectedIds.includes(id));
    setSelectedIds(allSelected ? [] : pageIds);
  }

  async function handleBulkUpdate() {
    if (selectedIds.length === 0) return;
    const ok = await list.act(
      () =>
        apiRequest("/admin/orders/bulk-status", {
          method: "POST",
          body: JSON.stringify({
            orderIds: selectedIds,
            status: bulkStatus,
            ...(bulkComment.trim() && { comment: bulkComment.trim() }),
          }),
        }),
      `Updated ${selectedIds.length} selected order(s) to ${statusLabel(bulkStatus)}.`
    );
    if (ok) {
      setSelectedIds([]);
      setBulkComment("");
    }
  }

  async function handleExport(format: "csv" | "xlsx") {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      params.set("format", format);
      if (search) params.set("search", search);
      if (status) params.set("status", status);
      if (paymentStatus) params.set("paymentStatus", paymentStatus);
      if (paymentMethod) params.set("paymentMethod", paymentMethod);
      if (startDate) params.set("startDate", `${startDate}T00:00:00`);
      if (endDate) params.set("endDate", `${endDate}T23:59:59.999`);
      if (product) params.set("product", product);
      if (categoryId) params.set("categoryId", categoryId);
      if (customer) params.set("customer", customer);
      if (minAmount) params.set("minAmount", minAmount);
      if (maxAmount) params.set("maxAmount", maxAmount);
      if (location) params.set("location", location);
      if (shipmentStatus) params.set("shipmentStatus", shipmentStatus);

      const res = await fetch(
        `${env.apiBaseUrl}/admin/orders/export?${params.toString()}`,
        { credentials: "include" }
      );
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fdealz-orders-${new Date().toISOString().slice(0, 10)}.${format === "xlsx" ? "xls" : "csv"}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      // Ignore silent export failure
    } finally {
      setExporting(false);
    }
  }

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
          ? " The customer already paid: initiate a refund from the order details panel."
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

  const activeFilterCount = [
    status,
    paymentStatus,
    paymentMethod,
    startDate,
    endDate,
    product,
    categoryId,
    customer,
    minAmount,
    maxAmount,
    location,
    shipmentStatus,
  ].filter(Boolean).length;

  return (
    <AdminShell
      title="Order Management"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search by order ID, customer name, email or mobile..."
      headerFilter={
        <div className="flex flex-wrap items-center gap-2">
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
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`h-9 rounded-full border px-3 text-xs font-semibold transition ${
              showFilters || activeFilterCount > 0
                ? "border-teal-700 bg-teal-50 text-teal-800"
                : "border-slate-200 bg-white text-slate-700 hover:border-teal-600"
            }`}
          >
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport("csv")}
            className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-teal-600 disabled:opacity-50"
          >
            Export CSV
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport("xlsx")}
            className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-teal-600 disabled:opacity-50"
          >
            Export Excel
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {showFilters && (
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Advanced Order Filters
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="text-xs font-semibold text-slate-500 hover:text-teal-700"
              >
                Clear all
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <label>
                <span className={adminFormLabelClass}>From Date</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={adminInputClass}
                />
              </label>
              <label>
                <span className={adminFormLabelClass}>To Date</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={adminInputClass}
                />
              </label>
              <label>
                <span className={adminFormLabelClass}>Payment Status</span>
                <select
                  value={paymentStatus}
                  onChange={(e) => setPaymentStatus(e.target.value)}
                  className={adminInputClass}
                >
                  <option value="">All</option>
                  {PAYMENT_STATUSES.map((ps) => (
                    <option key={ps} value={ps}>
                      {statusLabel(ps)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={adminFormLabelClass}>Payment Method</span>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className={adminInputClass}
                >
                  <option value="">All</option>
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={adminFormLabelClass}>Shipping Status</span>
                <select
                  value={shipmentStatus}
                  onChange={(e) => setShipmentStatus(e.target.value)}
                  className={adminInputClass}
                >
                  <option value="">All</option>
                  {SHIPMENT_STATUSES.map((ss) => (
                    <option key={ss} value={ss}>
                      {statusLabel(ss)}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={adminFormLabelClass}>Product / SKU</span>
                <input
                  type="text"
                  placeholder="Product name or SKU"
                  value={product}
                  onChange={(e) => setProduct(e.target.value)}
                  className={adminInputClass}
                />
              </label>
              <label>
                <span className={adminFormLabelClass}>Category</span>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className={adminInputClass}
                >
                  <option value="">All Categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={adminFormLabelClass}>Customer</span>
                <input
                  type="text"
                  placeholder="Name, email, phone, ID"
                  value={customer}
                  onChange={(e) => setCustomer(e.target.value)}
                  className={adminInputClass}
                />
              </label>
              <label>
                <span className={adminFormLabelClass}>Delivery Location</span>
                <input
                  type="text"
                  placeholder="City, state or pincode"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className={adminInputClass}
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className={adminFormLabelClass}>Min ₹</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={minAmount}
                    onChange={(e) => setMinAmount(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Max ₹</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="Any"
                    value={maxAmount}
                    onChange={(e) => setMaxAmount(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
              </div>
            </div>
          </div>
        )}

        {selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-3">
            <span className="text-xs font-semibold text-teal-900">
              {selectedIds.length} order(s) selected
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value)}
                className="rounded-lg border border-teal-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {statusLabel(s)}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Optional note..."
                value={bulkComment}
                onChange={(e) => setBulkComment(e.target.value)}
                className="rounded-lg border border-teal-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
              />
              <button
                type="button"
                disabled={list.busy}
                onClick={() => void handleBulkUpdate()}
                className={adminPrimaryButtonClass}
              >
                Apply Bulk Update
              </button>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className={adminSecondaryButtonClass}
              >
                Clear
              </button>
            </div>
          </div>
        )}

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
                    body: JSON.stringify(courier),
                  }),
                `${open.orderNumber} shipment updated.`
              )
            }
            onSaveNotes={(notes) =>
              list.act(
                () =>
                  apiRequest(`/admin/orders/${open.id}/notes`, {
                    method: "PATCH",
                    body: JSON.stringify({ notes }),
                  }),
                `Saved internal notes for ${open.orderNumber}.`
              )
            }
            onNotify={(message) =>
              list.act(
                () =>
                  apiRequest(`/admin/orders/${open.id}/notify`, {
                    method: "POST",
                    body: JSON.stringify({ message }),
                  }),
                `Notification sent to ${customerEmail(open)}.`
              )
            }
            onRefund={(paymentId, amount, refundReason) =>
              list.act(
                () =>
                  apiRequest(`/admin/payments/${paymentId}/refund`, {
                    method: "POST",
                    body: JSON.stringify({ amount, reason: refundReason }),
                  }),
                `Refund of ${formatINR(amount)} initiated for ${open.orderNumber}.`
              )
            }
            onClose={() => setOpenId(null)}
          />
        )}

        <div className="flex items-center gap-2 text-xs text-slate-600">
          <label className="flex cursor-pointer items-center gap-1.5 font-medium">
            <input
              type="checkbox"
              checked={
                list.items.length > 0 &&
                list.items.every((o) => selectedIds.includes(o.id))
              }
              onChange={toggleSelectAll}
              className="h-4 w-4 rounded border-slate-300 text-teal-700"
            />
            Select all on page
          </label>
        </div>

        <AdminTable
          columns={["", "Order", "Customer", "Payment", "Total", "Status", "Actions"]}
          loading={list.loading}
          isEmpty={list.items.length === 0}
          emptyText="No orders found."
          pagination={list.pagination}
          onPage={list.setPage}
        >
          {list.items.map((order) => (
            <tr key={order.id} className="hover:bg-slate-50/70">
              <td className="p-3.5">
                <input
                  type="checkbox"
                  aria-label={`Select ${order.orderNumber}`}
                  checked={selectedIds.includes(order.id)}
                  onChange={() => toggleSelect(order.id)}
                  className="h-4 w-4 rounded border-slate-300 text-teal-700"
                />
              </td>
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
                {order.shippingAddressSnapshot.city && (
                  <span className="block text-[11px] text-slate-400">
                    {order.shippingAddressSnapshot.city}
                    {order.shippingAddressSnapshot.state
                      ? `, ${order.shippingAddressSnapshot.state}`
                      : ""}
                  </span>
                )}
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
