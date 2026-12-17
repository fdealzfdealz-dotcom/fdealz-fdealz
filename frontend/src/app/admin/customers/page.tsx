"use client";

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
import { formatINR } from "@/utils";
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
  customerProfile?: {
    customerNumber: string | null;
    companyName: string | null;
    taxId: string | null;
  } | null;
  addresses?: CustomerAddressRow[];
  orders?: CustomerOrderSummary[];
  _count: { orders: number };
}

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
                <span className="font-bold text-slate-900">
                  {addr.fullName}
                </span>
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
                <span className="font-mono">{addr.postalCode}</span> (
                {addr.country})
              </p>
              <p className="mt-1 text-slate-500">
                Phone:{" "}
                <span className="font-medium text-slate-700">{addr.phone}</span>
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AdminCustomersPage() {
  const [viewingCustomer, setViewingCustomer] = useState<CustomerRow | null>(null);
  const [editingCustomer, setEditingCustomer] = useState<CustomerRow | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomerRow | null>(null);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [taxId, setTaxId] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [search, setSearch] = useState("");

  const list = useAdminList<CustomerRow>("/admin/customers", { search });
  const customers = list.items;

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
      "Customer updated."
    );
    if (saved) setEditingCustomer(null);
  }

  function handleToggleActive(c: CustomerRow) {
    void list.act(
      () =>
        apiRequest(`/admin/customers/${c.id}`, {
          method: "PATCH",
          body: JSON.stringify({ isActive: !c.isActive }),
        }),
      c.isActive
        ? `${c.email} can no longer sign in.`
        : `${c.email} can sign in again.`
    );
  }

  function handleDelete() {
    if (!deleteTarget) return;
    const { id } = deleteTarget;
    setDeleteTarget(null);
    setViewingCustomer(null);
    void list.act(
      () => apiRequest(`/admin/customers/${id}`, { method: "DELETE" }),
      "Customer deleted."
    );
  }

  return (
    <AdminShell
      title="Customers"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search customers by ID, email, name, or phone..."
    >
      <div className="space-y-4">
        <AdminNotice error={list.error} notice={list.notice} />

        {editingCustomer && (
          <form
            onSubmit={handleSaveEdit}
            className={`${adminFormCardClass} border-teal-200/80`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
                  Customer Editor
                </p>
                <h2 className="mt-0.5 text-base font-bold text-slate-900">
                  {editingCustomer.email}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className={adminFormLabelClass}>First Name *</label>
                <input
                  type="text"
                  required
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Last Name *</label>
                <input
                  type="text"
                  required
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Mobile Number</label>
                <input
                  type="tel"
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
                <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                  />
                  Active Account
                </label>
              </div>
            </div>
            <SavedAddressesList addresses={editingCustomer.addresses} />
            <div className="flex gap-2">
              <button type="submit" className={adminPrimaryButtonClass}>
                Save Customer
              </button>
              <button
                type="button"
                onClick={() => setEditingCustomer(null)}
                className={adminSecondaryButtonClass}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {viewingCustomer && !editingCustomer && (
          <div className="rounded-xl border border-teal-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Customer Profile
                </p>
                <h3 className="text-base font-bold text-slate-900">
                  {[viewingCustomer.firstName, viewingCustomer.lastName]
                    .filter(Boolean)
                    .join(" ") || viewingCustomer.email}
                </h3>
                <p className="text-xs text-slate-500">
                  {viewingCustomer.customerProfile?.customerNumber && (
                    <span className="mr-2 font-mono font-semibold text-slate-800">
                      {viewingCustomer.customerProfile.customerNumber}
                    </span>
                  )}
                  {viewingCustomer.email}
                </p>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(viewingCustomer)}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => setViewingCustomer(null)}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Mobile Number
                </p>
                <p className="mt-0.5 font-medium text-slate-800">
                  {viewingCustomer.phone || "—"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Company Name
                </p>
                <p className="mt-0.5 font-medium text-slate-800">
                  {viewingCustomer.customerProfile?.companyName || "—"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  GSTIN / Tax ID
                </p>
                <p className="mt-0.5 font-mono font-medium text-slate-800">
                  {viewingCustomer.customerProfile?.taxId || "—"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Account Status
                </p>
                <p className="mt-0.5">
                  <StatusPill
                    status={viewingCustomer.isActive ? "ACTIVE" : "INACTIVE"}
                    label={viewingCustomer.isActive ? "Active" : "Disabled"}
                  />
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Email Verified
                </p>
                <p className="mt-0.5 font-medium text-slate-800">
                  {viewingCustomer.emailVerified ? "Verified" : "Not verified"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Joined Date
                </p>
                <p className="mt-0.5 font-medium text-slate-800">
                  {viewingCustomer.createdAt
                    ? formatDate(viewingCustomer.createdAt)
                    : "—"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Last Sign-In
                </p>
                <p className="mt-0.5 font-medium text-slate-800">
                  {viewingCustomer.lastLoginAt
                    ? formatDate(viewingCustomer.lastLoginAt)
                    : "Never"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Total Orders
                </p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {viewingCustomer._count.orders}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <SavedAddressesList addresses={viewingCustomer.addresses} />
            </div>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                Recent Orders ({viewingCustomer.orders?.length ?? 0})
              </p>
              {!viewingCustomer.orders || viewingCustomer.orders.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500">No orders yet.</p>
              ) : (
                <div className="mt-2 overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                      <tr>
                        <th className="p-2.5">Order #</th>
                        <th className="p-2.5">Date</th>
                        <th className="p-2.5">Amount</th>
                        <th className="p-2.5">Status</th>
                        <th className="p-2.5">Payment</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {viewingCustomer.orders.map((ord) => (
                        <tr key={ord.id}>
                          <td className="p-2.5 font-mono font-semibold text-slate-900">
                            {ord.orderNumber}
                          </td>
                          <td className="p-2.5 text-slate-600">
                            {formatDate(ord.placedAt)}
                          </td>
                          <td className="p-2.5 font-semibold text-slate-900">
                            {formatINR(ord.grandTotal)}
                          </td>
                          <td className="p-2.5">
                            <StatusPill status={ord.status} />
                          </td>
                          <td className="p-2.5">
                            <StatusPill status={ord.paymentStatus} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {!editingCustomer && !viewingCustomer && (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3">Customer ID</th>
                  <th className="p-3">Customer</th>
                  <th className="p-3">Email</th>
                  <th className="p-3">Mobile</th>
                  <th className="p-3">Address</th>
                  <th className="p-3">Company / GSTIN</th>
                  <th className="p-3">Orders</th>
                  <th className="p-3">Status</th>
                  <th className="p-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-5 text-slate-500">
                      {list.loading ? "Loading..." : "No customers found."}
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => {
                    const primaryAddress =
                      c.addresses?.find((a) => a.isDefault) || c.addresses?.[0];
                    const extraAddresses = (c.addresses?.length ?? 0) - 1;
                    return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="whitespace-nowrap p-3 font-mono text-xs font-semibold text-slate-900">
                        {c.customerProfile?.customerNumber || "—"}
                      </td>
                      <td className="p-3 font-medium text-slate-900">
                        {[c.firstName, c.lastName].filter(Boolean).join(" ") || "—"}
                      </td>
                      <td className="p-3 text-xs text-slate-700">{c.email}</td>
                      <td className="p-3 text-xs text-slate-700">
                        {c.phone || "—"}
                      </td>
                      <td className="max-w-[220px] p-3 text-xs text-slate-600">
                        {primaryAddress ? (
                          <div>
                            <p className="truncate font-medium text-slate-800">
                              {primaryAddress.addressLine1}
                            </p>
                            <p className="truncate text-[11px] text-slate-500">
                              {primaryAddress.city} - {primaryAddress.postalCode}
                              {extraAddresses > 0 ? ` (+${extraAddresses} more)` : ""}
                            </p>
                          </div>
                        ) : (
                          "—"
                        )}
                      </td>
                      <td className="p-3 text-xs text-slate-600">
                        {c.customerProfile?.companyName || c.customerProfile?.taxId
                          ? [
                              c.customerProfile?.companyName,
                              c.customerProfile?.taxId,
                            ]
                              .filter(Boolean)
                              .join(" · ")
                          : "—"}
                      </td>
                      <td className="p-3 text-xs font-semibold text-slate-800">
                        {c._count.orders}
                      </td>
                      <td className="p-3 text-xs">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            c.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-slate-100 text-slate-600"
                          }`}
                        >
                          {c.isActive ? "Active" : "Disabled"}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="flex justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setViewingCustomer(c)}
                            aria-label="View Customer Details"
                            title="View Customer Details"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-800 transition hover:bg-teal-100"
                          >
                            <EyeIcon />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            aria-label="Edit Customer"
                            title="Edit Customer"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100"
                          >
                            <PencilIcon />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleActive(c)}
                            aria-label={c.isActive ? "Disable Customer" : "Enable Customer"}
                            title={c.isActive ? "Disable Customer" : "Enable Customer"}
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-amber-200 bg-amber-50 text-amber-700 transition hover:bg-amber-100"
                          >
                            <PowerIcon />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            aria-label="Delete Customer"
                            title="Delete Customer"
                            className="flex h-7 w-7 items-center justify-center rounded-lg border border-red-200 bg-red-50/70 text-red-600 transition hover:bg-red-100"
                          >
                            <TrashIcon />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            {list.pagination && list.pagination.totalPages > 1 && (
              <Pager pagination={list.pagination} onPage={list.setPage} />
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Customer"
        description={`Delete customer ${deleteTarget?.email ?? ""}? This cannot be undone.`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </AdminShell>
  );
}
