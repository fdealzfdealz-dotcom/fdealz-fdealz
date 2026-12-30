"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  EyeIcon,
  PencilIcon,
  PowerIcon,
  TrashIcon,
} from "@/components/admin/AdminActionIcons";
import { AdminNotice, Pager, StatusPill } from "@/components/admin/AdminList";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/formStyles";
import { useAdminList } from "@/components/admin/useAdminList";
import { apiRequest } from "@/services";
import type { ApiResponse } from "@/types";
import { env, formatINR } from "@/utils";
import { formatDate } from "@/utils/format";

interface CustomerAddressRow {
  id: string;
  label: string | null;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

interface CustomerOrderSummary {
  id: string;
  orderNumber: string;
  grandTotal: string;
  status: string;
  paymentStatus: string;
  placedAt: string;
}

interface CustomerRow {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  isActive: boolean;
  emailVerified?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
  totalSpent?: string;
  averageOrderValue?: string;
  lastOrderDate?: string | null;
  segment?: string;
  customerProfile?: {
    customerNumber: string | null;
    companyName: string | null;
    taxId: string | null;
  } | null;
  addresses?: CustomerAddressRow[];
  orders?: CustomerOrderSummary[];
  _count: { orders: number };
}

interface CustomerDetail360 extends CustomerRow {
  totalOrders: number;
  notes: string;
  orders: Array<
    CustomerOrderSummary & {
      payments: Array<{
        id: string;
        provider: string;
        status: string;
        amount: string;
        paidAt: string | null;
        createdAt: string;
        refunds: Array<{
          id: string;
          amount: string;
          status: string;
          reason: string | null;
          createdAt: string;
        }>;
      }>;
    }
  >;
  returnRequests: Array<{
    id: string;
    returnNumber: string;
    status: string;
    reason: string;
    requestedAt: string;
    order: { orderNumber: string };
    refunds: Array<{ id: string; amount: string; status: string }>;
  }>;
  couponUsages: Array<{
    id: string;
    discountApplied: string;
    usedAt: string;
    coupon: { code: string; discountType: string };
    order: { orderNumber: string; grandTotal: string };
  }>;
  wishlistItems: Array<{
    id: string;
    createdAt: string;
    product: { id: string; name: string; slug: string; basePrice: string };
    variant: { name: string; sku: string; price: string } | null;
  }>;
  reviews: Array<{
    id: string;
    rating: number;
    title: string | null;
    comment: string | null;
    status: string;
    createdAt: string;
    product: { id: string; name: string; slug: string };
  }>;
}

const SEGMENTS = [
  { id: "all", label: "All Customers" },
  { id: "new", label: "New" },
  { id: "returning", label: "Returning" },
  { id: "vip", label: "VIP" },
  { id: "high_value", label: "High-Value" },
  { id: "inactive", label: "Inactive / Blocked" },
] as const;

function SavedAddressesList({
  addresses,
}: {
  addresses?: CustomerAddressRow[];
}) {
  return (
    <div className="border-t border-slate-100 pt-4">
      <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
        Saved Addresses ({addresses?.length ?? 0})
      </p>
      {!addresses || addresses.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500">No saved addresses yet.</p>
      ) : (
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          {addresses.map((addr) => (
            <div
              key={addr.id}
              className="rounded-xl border border-slate-200 bg-slate-50/50 p-3 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-slate-900">{addr.fullName}</span>
                <div className="flex gap-1.5">
                  {addr.label && (
                    <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                      {addr.label}
                    </span>
                  )}
                  {addr.isDefault && (
                    <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                      Default
                    </span>
                  )}
                </div>
              </div>
              <p className="mt-1 text-slate-700">
                {addr.addressLine1}
                {addr.addressLine2 ? `, ${addr.addressLine2}` : ""}
              </p>
              <p className="text-slate-700">
                {addr.city}, {addr.state} -{" "}
                <span className="font-mono">{addr.postalCode}</span> ({addr.country})
              </p>
              <p className="mt-1 text-slate-500">
                Phone: <span className="font-medium text-slate-700">{addr.phone}</span>
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminCustomersPage() {
  const [viewingCustomer, setViewingCustomer] = useState<CustomerDetail360 | null>(null);
  const [viewTab, setViewTab] = useState<
    "overview" | "orders" | "returns" | "coupons" | "wishlist" | "notes"
  >("overview");
  const [customerNotes, setCustomerNotes] = useState("");
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [editingCustomer, setEditingCustomer] = useState<CustomerRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerRow | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [isActive, setIsActive] = useState(true);

  const [search, setSearch] = useState("");
  const [segment, setSegment] = useState<string>("all");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [minSpent, setMinSpent] = useState("");
  const [maxSpent, setMaxSpent] = useState("");
  const [minOrders, setMinOrders] = useState("");
  const [maxOrders, setMaxOrders] = useState("");
  const [location, setLocation] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [exporting, setExporting] = useState(false);

  const list = useAdminList<CustomerRow>("/admin/customers", {
    search,
    segment,
    startDate: startDate ? `${startDate}T00:00:00` : "",
    endDate: endDate ? `${endDate}T23:59:59.999` : "",
    minSpent,
    maxSpent,
    minOrders,
    maxOrders,
    location,
  });
  const customers = list.items;

  async function openView(c: CustomerRow) {
    setEditingCustomer(null);
    setViewTab("overview");
    setLoadingDetail(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
    try {
      const res = await apiRequest<ApiResponse<CustomerDetail360>>(
        `/admin/customers/${c.id}`
      );
      if (res.data) {
        setViewingCustomer(res.data);
        setCustomerNotes(res.data.notes ?? "");
      }
    } catch {
      // Fallback
    } finally {
      setLoadingDetail(false);
    }
  }

  function openEdit(c: CustomerRow) {
    setViewingCustomer(null);
    setEditingCustomer(c);
    setFirstName(c.firstName ?? "");
    setLastName(c.lastName ?? "");
    setPhone(c.phone ?? "");
    setCompanyName(c.customerProfile?.companyName ?? "");
    setTaxId(c.customerProfile?.taxId ?? "");
    setIsActive(c.isActive);
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!editingCustomer) return;
    const saved = await list.act(
      () =>
        apiRequest(`/admin/customers/${editingCustomer.id}`, {
          method: "PATCH",
          body: JSON.stringify({
            firstName: firstName.trim() || undefined,
            lastName: lastName.trim() || undefined,
            phone: phone.trim() || null,
            companyName: companyName.trim() || null,
            taxId: taxId.trim() || null,
            isActive,
          }),
        }),
      "Customer details updated."
    );
    if (saved) setEditingCustomer(null);
  }

  async function handleSaveNotes(e: FormEvent) {
    e.preventDefault();
    if (!viewingCustomer) return;
    await list.act(
      () =>
        apiRequest(`/admin/customers/${viewingCustomer.id}/notes`, {
          method: "PATCH",
          body: JSON.stringify({ notes: customerNotes }),
        }),
      "Customer notes saved."
    );
  }

  async function handleToggleActive(c: CustomerRow) {
    const next = !c.isActive;
    await list.act(
      () =>
        apiRequest(`/admin/customers/${c.id}`, {
          method: "PATCH",
          body: JSON.stringify({ isActive: next }),
        }),
      `${c.email} is now ${next ? "active (unblocked)" : "blocked / inactive"}.`
    );
  }

  async function handleExport(format: "csv" | "xlsx") {
    setExporting(true);
    try {
      const params = new URLSearchParams({ format });
      if (search) params.set("search", search);
      if (segment && segment !== "all") params.set("segment", segment);
      if (startDate) params.set("startDate", `${startDate}T00:00:00`);
      if (endDate) params.set("endDate", `${endDate}T23:59:59.999`);
      if (minSpent) params.set("minSpent", minSpent);
      if (maxSpent) params.set("maxSpent", maxSpent);
      if (minOrders) params.set("minOrders", minOrders);
      if (maxOrders) params.set("maxOrders", maxOrders);
      if (location) params.set("location", location);

      const res = await fetch(
        `${env.apiBaseUrl}/admin/customers/export?${params.toString()}`,
        { credentials: "include" }
      );
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fdealz-customers-${new Date().toISOString().slice(0, 10)}.${format === "xlsx" ? "xls" : "csv"}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  return (
    <AdminShell
      title="Customer Management"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search by name, email, phone, or customer #..."
      headerFilter={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`h-9 rounded-full border px-3 text-xs font-semibold transition ${
              showFilters
                ? "border-teal-700 bg-teal-50 text-teal-800"
                : "border-slate-200 bg-white text-slate-700 hover:border-teal-600"
            }`}
          >
            Filters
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
        {/* Customer Segments Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          {SEGMENTS.map((seg) => (
            <button
              key={seg.id}
              type="button"
              onClick={() => setSegment(seg.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                segment === seg.id
                  ? "bg-teal-700 text-white shadow-sm"
                  : "border border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-300"
              }`}
            >
              {seg.label}
            </button>
          ))}
        </div>

        {showFilters && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Customer Filters
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setSegment("all");
                  setStartDate("");
                  setEndDate("");
                  setMinSpent("");
                  setMaxSpent("");
                  setMinOrders("");
                  setMaxOrders("");
                  setLocation("");
                }}
                className="text-xs font-semibold text-slate-500 hover:text-teal-700"
              >
                Clear all
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <label>
                <span className={adminFormLabelClass}>Registered From</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className={adminInputClass}
                />
              </label>
              <label>
                <span className={adminFormLabelClass}>Registered To</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className={adminInputClass}
                />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className={adminFormLabelClass}>Min Spent ₹</span>
                  <input
                    type="number"
                    min="0"
                    value={minSpent}
                    onChange={(e) => setMinSpent(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Max Spent ₹</span>
                  <input
                    type="number"
                    min="0"
                    value={maxSpent}
                    onChange={(e) => setMaxSpent(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <label>
                  <span className={adminFormLabelClass}>Min Orders</span>
                  <input
                    type="number"
                    min="0"
                    value={minOrders}
                    onChange={(e) => setMinOrders(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Max Orders</span>
                  <input
                    type="number"
                    min="0"
                    value={maxOrders}
                    onChange={(e) => setMaxOrders(e.target.value)}
                    className={adminInputClass}
                  />
                </label>
              </div>
              <label>
                <span className={adminFormLabelClass}>Location (City/State/Pin)</span>
                <input
                  type="text"
                  placeholder="e.g. Hyderabad, 500001"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className={adminInputClass}
                />
              </label>
            </div>
          </div>
        )}

        <AdminNotice error={list.error} notice={list.notice} />

        {loadingDetail && (
          <div className="rounded-xl border border-teal-200 bg-white p-5 text-xs text-slate-500">
            Loading complete customer profile...
          </div>
        )}

        {viewingCustomer && !loadingDetail && (
          <div className={`${adminFormCardClass} border-teal-200/80 space-y-4`}>
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Customer 360° Profile
                </p>
                <h2 className="mt-0.5 text-base font-bold text-slate-900">
                  {[viewingCustomer.firstName, viewingCustomer.lastName]
                    .filter(Boolean)
                    .join(" ") || viewingCustomer.email}
                </h2>
                <p className="text-xs text-slate-500">
                  {viewingCustomer.email}
                  {viewingCustomer.phone ? ` · ${viewingCustomer.phone}` : ""}
                  {viewingCustomer.customerProfile?.customerNumber
                    ? ` · ${viewingCustomer.customerProfile.customerNumber}`
                    : ""}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(viewingCustomer)}
                  className={adminSecondaryButtonClass}
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setViewingCustomer(null)}
                  className={adminSecondaryButtonClass}
                >
                  Close
                </button>
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-5">
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                <p className="text-slate-500">Total Orders</p>
                <p className="mt-1 text-base font-bold text-slate-900">
                  {viewingCustomer.totalOrders}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                <p className="text-slate-500">Total Purchase</p>
                <p className="mt-1 font-mono text-base font-bold text-teal-800">
                  {formatINR(viewingCustomer.totalSpent ?? 0)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                <p className="text-slate-500">Avg Order Value</p>
                <p className="mt-1 font-mono text-base font-bold text-slate-900">
                  {formatINR(viewingCustomer.averageOrderValue ?? 0)}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                <p className="text-slate-500">Last Order</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {viewingCustomer.lastOrderDate
                    ? formatDate(viewingCustomer.lastOrderDate)
                    : "Never"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs">
                <p className="text-slate-500">Registered</p>
                <p className="mt-1 font-semibold text-slate-900">
                  {viewingCustomer.createdAt
                    ? formatDate(viewingCustomer.createdAt)
                    : "—"}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5 border-b border-slate-100 pb-2 text-xs font-semibold">
              {[
                { id: "overview" as const, label: "Addresses" },
                { id: "orders" as const, label: `Orders & Payments (${viewingCustomer.orders.length})` },
                { id: "returns" as const, label: `Returns & Refunds (${viewingCustomer.returnRequests.length})` },
                { id: "coupons" as const, label: `Coupons (${viewingCustomer.couponUsages.length})` },
                {
                  id: "wishlist" as const,
                  label: `Wishlist & Reviews (${viewingCustomer.wishlistItems.length + viewingCustomer.reviews.length})`,
                },
                { id: "notes" as const, label: "Customer Notes" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setViewTab(tab.id)}
                  className={`rounded-lg px-3 py-1.5 transition ${
                    viewTab === tab.id
                      ? "bg-teal-700 text-white"
                      : "text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {viewTab === "overview" && (
              <SavedAddressesList addresses={viewingCustomer.addresses} />
            )}

            {viewTab === "orders" && (
              <div className="space-y-3 text-xs">
                {viewingCustomer.orders.length === 0 ? (
                  <p className="text-slate-500">No orders placed yet.</p>
                ) : (
                  viewingCustomer.orders.map((o) => (
                    <div
                      key={o.id}
                      className="rounded-lg border border-slate-200 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-mono font-bold text-slate-900">
                          {o.orderNumber}
                        </span>
                        <div className="flex items-center gap-2">
                          <StatusPill status={o.status} />
                          <span className="font-mono font-bold text-slate-900">
                            {formatINR(o.grandTotal)}
                          </span>
                          <span className="text-slate-500">
                            {formatDate(o.placedAt)}
                          </span>
                        </div>
                      </div>
                      {o.payments.length > 0 && (
                        <div className="mt-2 border-t border-slate-100 pt-2 text-[11px] text-slate-600">
                          Payments:{" "}
                          {o.payments
                            .map(
                              (p) =>
                                `${p.provider} · ${formatINR(p.amount)} (${p.status})`
                            )
                            .join(" | ")}
                        </div>
                      )}
                    </div>
                  ))
                )}
              </div>
            )}

            {viewTab === "returns" && (
              <div className="space-y-2 text-xs">
                {viewingCustomer.returnRequests.length === 0 ? (
                  <p className="text-slate-500">No return or refund requests.</p>
                ) : (
                  viewingCustomer.returnRequests.map((r) => (
                    <div
                      key={r.id}
                      className="flex flex-wrap items-center justify-between rounded-lg border border-slate-200 p-3"
                    >
                      <div>
                        <span className="font-mono font-bold text-slate-900">
                          {r.returnNumber}
                        </span>{" "}
                        · Order {r.order.orderNumber}
                        <p className="text-slate-600">{r.reason}</p>
                      </div>
                      <StatusPill status={r.status} />
                    </div>
                  ))
                )}
              </div>
            )}

            {viewTab === "coupons" && (
              <div className="space-y-2 text-xs">
                {viewingCustomer.couponUsages.length === 0 ? (
                  <p className="text-slate-500">No coupons used.</p>
                ) : (
                  viewingCustomer.couponUsages.map((cu) => (
                    <div
                      key={cu.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 p-3"
                    >
                      <span>
                        <strong className="font-mono">{cu.coupon.code}</strong> on{" "}
                        {cu.order.orderNumber}
                      </span>
                      <span className="font-mono font-semibold text-emerald-700">
                        Saved {formatINR(cu.discountApplied)}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}

            {viewTab === "wishlist" && (
              <div className="grid gap-4 sm:grid-cols-2 text-xs">
                <div>
                  <p className="font-bold text-slate-800">
                    Wishlist ({viewingCustomer.wishlistItems.length})
                  </p>
                  {viewingCustomer.wishlistItems.length === 0 ? (
                    <p className="mt-1 text-slate-500">Empty wishlist.</p>
                  ) : (
                    <ul className="mt-2 space-y-1.5">
                      {viewingCustomer.wishlistItems.map((w) => (
                        <li key={w.id} className="rounded border border-slate-100 p-2">
                          <Link
                            href={`/products/${w.product.slug}`}
                            target="_blank"
                            className="font-semibold text-teal-800 hover:underline"
                          >
                            {w.product.name}
                          </Link>
                          <span className="ml-2 font-mono text-slate-600">
                            {formatINR(w.variant?.price ?? w.product.basePrice)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <p className="font-bold text-slate-800">
                    Reviews ({viewingCustomer.reviews.length})
                  </p>
                  {viewingCustomer.reviews.length === 0 ? (
                    <p className="mt-1 text-slate-500">No reviews written.</p>
                  ) : (
                    <ul className="mt-2 space-y-1.5">
                      {viewingCustomer.reviews.map((rev) => (
                        <li key={rev.id} className="rounded border border-slate-100 p-2">
                          <div className="font-semibold text-slate-900">
                            {rev.product.name} · ★ {rev.rating}/5
                          </div>
                          {rev.comment && (
                            <p className="text-slate-600">{rev.comment}</p>
                          )}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            {viewTab === "notes" && (
              <form onSubmit={handleSaveNotes} className="space-y-2">
                <textarea
                  rows={3}
                  placeholder="Internal notes about this customer..."
                  value={customerNotes}
                  onChange={(e) => setCustomerNotes(e.target.value)}
                  className={adminInputClass}
                />
                <button
                  type="submit"
                  disabled={list.busy}
                  className={adminPrimaryButtonClass}
                >
                  Save Customer Notes
                </button>
              </form>
            )}
          </div>
        )}

        {editingCustomer && (
          <form
            onSubmit={handleSaveEdit}
            className={`${adminFormCardClass} border-teal-200/80`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Edit Customer
                </p>
                <h2 className="mt-0.5 text-base font-bold text-slate-900">
                  {editingCustomer.email}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className={adminSecondaryButtonClass}
              >
                Cancel
              </button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div>
                <label className={adminFormLabelClass}>First Name</label>
                <input
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Last Name</label>
                <input
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Phone</label>
                <input
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Company Name</label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>GSTIN / Tax ID</label>
                <input
                  type="text"
                  value={taxId}
                  onChange={(e) => setTaxId(e.target.value)}
                  className={`${adminInputClass} font-mono uppercase`}
                />
              </div>
              <div className="flex items-end pb-1">
                <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="h-4 w-4 accent-teal-700"
                  />
                  Active Account (untick to block)
                </label>
              </div>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="submit"
                disabled={list.busy}
                className={adminPrimaryButtonClass}
              >
                Save Changes
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          {list.loading ? (
            <p className="p-5 text-sm text-slate-500">Loading customers...</p>
          ) : customers.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No customers found.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Contact</th>
                  <th className="p-3.5">Segment</th>
                  <th className="p-3.5">Orders &amp; Spend</th>
                  <th className="p-3.5">Last Order</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.map((c) => {
                  const fullName =
                    [c.firstName, c.lastName].filter(Boolean).join(" ") ||
                    "Registered User";
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5">
                        <span className="block font-semibold text-slate-900">
                          {fullName}
                        </span>
                        <span className="block font-mono text-[11px] text-slate-500">
                          {c.customerProfile?.customerNumber ?? "—"} · Joined{" "}
                          {c.createdAt ? formatDate(c.createdAt) : "—"}
                        </span>
                      </td>
                      <td className="p-3.5 text-xs text-slate-600">
                        <span className="block text-slate-800">{c.email}</span>
                        <span className="block text-slate-500">
                          {c.phone || "No phone"}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                          {c.segment ?? "New"}
                        </span>
                      </td>
                      <td className="p-3.5 text-xs">
                        <span className="block font-mono font-bold text-slate-900">
                          {formatINR(c.totalSpent ?? 0)}
                        </span>
                        <span className="block text-[11px] text-slate-500">
                          {c._count.orders} orders · AOV{" "}
                          {formatINR(c.averageOrderValue ?? 0)}
                        </span>
                      </td>
                      <td className="p-3.5 text-xs text-slate-600">
                        {c.lastOrderDate ? formatDate(c.lastOrderDate) : "Never"}
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                            c.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-red-50 text-red-700"
                          }`}
                        >
                          {c.isActive ? "Active" : "Blocked"}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => void openView(c)}
                            aria-label="View customer"
                            title="View 360° profile"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-800 hover:bg-teal-100"
                          >
                            <EyeIcon />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            aria-label="Edit customer"
                            title="Edit customer"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
                          >
                            <PencilIcon />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleActive(c)}
                            aria-label={c.isActive ? "Block customer" : "Unblock customer"}
                            title={c.isActive ? "Block customer" : "Unblock customer"}
                            className={`flex h-8 w-8 items-center justify-center rounded-lg border ${
                              c.isActive
                                ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            <PowerIcon />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            aria-label="Delete customer"
                            title="Delete customer"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50/70 text-red-600 hover:bg-red-100"
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {list.pagination && list.pagination.totalPages > 1 && (
            <Pager pagination={list.pagination} onPage={list.setPage} />
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Customer"
        description={`Delete customer ${deleteTarget?.email ?? ""}?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          const target = deleteTarget;
          setDeleteTarget(null);
          await list.act(
            () =>
              apiRequest(`/admin/customers/${target.id}`, {
                method: "DELETE",
              }),
            `${target.email} deleted.`
          );
        }}
      />
    </AdminShell>
  );
}
