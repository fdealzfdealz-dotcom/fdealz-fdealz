"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import { Container } from "@/components";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import {
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
} from "@/components/admin/formStyles";
import { useAuth } from "@/hooks";
import { ApiClientError, authService, customerService } from "@/services";
import type {
  CustomerAddress,
  CustomerOrder,
  CustomerReturn,
  CustomerReview,
} from "@/services/customerService";

type Tab = "profile" | "addresses" | "orders" | "returns" | "reviews";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isLoading, setUser, refreshUser, logout } = useAuth();
  const [tab, setTab] = useState<Tab>("profile");
  const [editingProfile, setEditingProfile] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [companyName, setCompanyName] = useState("");
  const [taxId, setTaxId] = useState("");

  const [addresses, setAddresses] = useState<CustomerAddress[]>([]);
  const [orders, setOrders] = useState<CustomerOrder[]>([]);
  const [returns, setReturns] = useState<CustomerReturn[]>([]);
  const [reviews, setReviews] = useState<CustomerReview[]>([]);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !user) {
      router.replace("/login");
    } else if (user) {
      setFirstName(user.firstName ?? "");
      setLastName(user.lastName ?? "");
      setPhone(user.phone ?? "");
      setCompanyName(user.customerProfile?.companyName ?? "");
      setTaxId(user.customerProfile?.taxId ?? "");
      customerService.listAddresses().then((r) => setAddresses(r.data ?? [])).catch(() => {});
      customerService.listOrders().then((r) => setOrders(r.data?.items ?? [])).catch(() => {});
      customerService.listReturns().then((r) => setReturns(r.data ?? [])).catch(() => {});
      customerService.listReviews().then((r) => setReviews(r.data ?? [])).catch(() => {});
    }
  }, [isLoading, user, router]);

  async function handleProfileUpdate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setStatusMessage(null);
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile({
        firstName: firstName.trim() || undefined,
        lastName: lastName.trim() || undefined,
        phone: phone.trim() || null,
        companyName: companyName.trim() || null,
        taxId: taxId.trim() || null,
      });
      if (res.data) setUser(res.data);
      await refreshUser();
      setEditingProfile(false);
      setStatusMessage("Profile updated and saved.");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Update failed");
    } finally {
      setSavingProfile(false);
    }
  }

  function handleCancelEdit() {
    if (user) {
      setFirstName(user.firstName ?? "");
      setLastName(user.lastName ?? "");
      setPhone(user.phone ?? "");
      setCompanyName(user.customerProfile?.companyName ?? "");
      setTaxId(user.customerProfile?.taxId ?? "");
    }
    setError(null);
    setEditingProfile(false);
  }

  async function handleLogout() {
    await logout(false);
    router.push("/login");
  }

  if (isLoading || !user) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
        <p className="text-sm text-slate-600">Loading account...</p>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <Container className="max-w-7xl py-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          {/* Left Account Sidebar */}
          <aside className="w-full flex-shrink-0 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm lg:sticky lg:top-24 lg:w-64">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-teal-700 text-xs font-bold uppercase text-white">
                {(user.firstName?.[0] ?? user.email[0] ?? "U").toUpperCase()}
              </div>
              <div className="min-w-0">
                <h1 className="text-sm font-bold text-slate-900">My Account</h1>
                <p className="truncate text-xs text-slate-500">{user.email}</p>
                {user.customerProfile?.customerNumber && (
                  <p className="mt-0.5 text-xs text-slate-600">
                    Customer ID:{" "}
                    <span className="font-mono font-semibold text-slate-900">
                      {user.customerProfile.customerNumber}
                    </span>
                  </p>
                )}
              </div>
            </div>

            <nav className="mt-4 flex flex-wrap gap-1.5 lg:flex-col">
              {(["profile", "addresses", "orders", "returns", "reviews"] as Tab[]).map(
                (t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTab(t)}
                    className={`flex items-center justify-between rounded-xl px-3.5 py-2 text-left text-xs font-semibold capitalize transition ${
                      tab === t
                        ? "bg-teal-700 text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <span>{t}</span>
                  </button>
                )
              )}
            </nav>

            <div className="mt-5 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center justify-center rounded-xl border border-red-200 bg-red-50/60 px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-100"
              >
                Sign Out
              </button>
            </div>
          </aside>

          {/* Right Content Panel */}
          <div className="min-w-0 flex-1 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm">
            {error && (
              <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
                {error}
              </div>
            )}
            {statusMessage && (
              <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-medium text-emerald-700">
                {statusMessage}
              </div>
            )}

            {tab === "profile" && (
              <div className="space-y-6">
              {/* Account Overview Strip */}
              <div className="grid gap-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4 sm:grid-cols-4">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Account Holder
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-slate-900">
                    {[user.firstName, user.lastName].filter(Boolean).join(" ") || "Customer"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Mobile Number
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-slate-800">
                    {user.phone || "Not added"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Account Status
                  </p>
                  <div className="mt-0.5 flex items-center gap-1.5">
                    <span className="inline-flex rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-semibold text-emerald-800">
                      {user.isActive ? "Active" : "Inactive"}
                    </span>
                    {user.emailVerified && (
                      <span className="inline-flex rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                        Verified
                      </span>
                    )}
                  </div>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                    Activity
                  </p>
                  <p className="mt-0.5 text-xs font-medium text-slate-700">
                    {orders.length} Orders · {addresses.length} Addresses
                  </p>
                </div>
              </div>

              {!editingProfile ? (
                <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Profile Details</h2>
                      <p className="text-xs text-slate-500">Your saved account information</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setStatusMessage(null);
                        setError(null);
                        setEditingProfile(true);
                      }}
                      className="inline-flex items-center justify-center rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
                    >
                      Edit Profile
                    </button>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        First Name
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-slate-900">
                        {user.firstName || "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Last Name
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-slate-900">
                        {user.lastName || "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Email Address
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-slate-900">
                        {user.email}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Mobile Number
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-slate-900">
                        {user.phone || "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Company Name
                      </p>
                      <p className="mt-0.5 text-xs font-semibold text-slate-900">
                        {user.customerProfile?.companyName || "—"}
                      </p>
                    </div>
                    <div className="rounded-xl border border-slate-100 bg-slate-50/60 px-3.5 py-2.5">
                      <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        GSTIN / Tax ID
                      </p>
                      <p className="mt-0.5 font-mono text-xs font-semibold text-slate-900">
                        {user.customerProfile?.taxId || "—"}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleProfileUpdate} className="space-y-3 rounded-2xl border border-teal-200/80 bg-white p-5">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                    <div>
                      <h2 className="text-base font-bold text-slate-900">Edit Profile Details</h2>
                      <p className="text-xs text-slate-500">Update your details and save</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="rounded-lg border border-slate-200 px-3 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className={adminFormLabelClass}>First Name *</label>
                      <input
                        type="text"
                        required
                        placeholder="First Name"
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
                        placeholder="Last Name"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        className={adminInputClass}
                      />
                    </div>
                    <div>
                      <label className={adminFormLabelClass}>Email Address</label>
                      <input
                        type="email"
                        value={user.email}
                        disabled
                        className={`${adminInputClass} cursor-not-allowed opacity-70`}
                      />
                    </div>
                    <div>
                      <label className={adminFormLabelClass}>Mobile Number</label>
                      <input
                        type="tel"
                        placeholder="e.g. +91 98765 43210"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        className={adminInputClass}
                      />
                    </div>
                    <div>
                      <label className={adminFormLabelClass}>Company Name (Optional)</label>
                      <input
                        type="text"
                        placeholder="Business / Company"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        className={adminInputClass}
                      />
                    </div>
                    <div>
                      <label className={adminFormLabelClass}>GSTIN / Tax ID (Optional)</label>
                      <input
                        type="text"
                        placeholder="e.g. 36AABCU9603R1ZM"
                        value={taxId}
                        onChange={(e) => setTaxId(e.target.value)}
                        className={`${adminInputClass} font-mono uppercase`}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={savingProfile}
                      className={adminPrimaryButtonClass}
                    >
                      {savingProfile ? "Saving..." : "Save Profile"}
                    </button>
                    <button
                      type="button"
                      onClick={handleCancelEdit}
                      className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {tab === "addresses" && (
            <div className="mt-6 space-y-3 text-sm">
              {addresses.length === 0 ? (
                <p className="text-slate-500">No saved addresses yet.</p>
              ) : (
                addresses.map((addr) => (
                  <div
                    key={addr.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-4"
                  >
                    <div>
                      <p className="font-semibold">{addr.fullName}</p>
                      <p className="text-xs text-slate-600">
                        {addr.addressLine1}, {addr.city}, {addr.state}{" "}
                        {addr.postalCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        customerService
                          .deleteAddress(addr.id)
                          .then(() =>
                            setAddresses((prev) =>
                              prev.filter((a) => a.id !== addr.id)
                            )
                          )
                      }
                      className="text-xs text-red-600"
                    >
                      Delete
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "orders" && (
            <div className="mt-6 space-y-3 text-sm">
              {orders.length === 0 ? (
                <p className="text-slate-500">No orders placed yet.</p>
              ) : (
                orders.map((order) => (
                  <div
                    key={order.id}
                    className="rounded-lg border border-slate-200 p-4"
                  >
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-mono font-semibold">
                          {order.orderNumber}
                        </p>
                        <p className="text-xs text-slate-500">
                          Status: {order.status} · Payment: {order.paymentStatus}
                        </p>
                      </div>
                      <span className="font-mono font-bold">
                        ₹{order.grandTotal}
                      </span>
                    </div>
                    {order.shipments && order.shipments.length > 0 && (
                      <div className="mt-2 border-t border-slate-100 pt-2 text-xs text-slate-600">
                        Courier: <strong>{order.shipments[0].carrier}</strong> ·
                        Tracking:{" "}
                        <span className="font-mono">
                          {order.shipments[0].trackingNumber ??
                            order.shipments[0].awbCode ??
                            "Pending"}
                        </span>{" "}
                        · Shipment Status: {order.shipments[0].status}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "returns" && (
            <div className="mt-6 space-y-3 text-sm">
              {returns.length === 0 ? (
                <p className="text-slate-500">No return requests found.</p>
              ) : (
                returns.map((ret) => (
                  <div
                    key={ret.id}
                    className="rounded-lg border border-slate-200 p-4"
                  >
                    <p className="font-mono font-semibold">
                      {ret.returnNumber} ({ret.status})
                    </p>
                    <p className="text-xs text-slate-600">{ret.reason}</p>
                  </div>
                ))
              )}
            </div>
          )}

          {tab === "reviews" && (
            <div className="mt-6 space-y-3 text-sm">
              {reviews.length === 0 ? (
                <p className="text-slate-500">No reviews submitted yet.</p>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-lg border border-slate-200 p-4"
                  >
                    <p className="font-semibold">
                      {rev.product.name} — {rev.rating}/5
                    </p>
                    {rev.comment && (
                      <p className="text-xs text-slate-600">{rev.comment}</p>
                    )}
                  </div>
                ))
              )}
            </div>
            )}
          </div>
        </div>
      </Container>
      <SiteFooter />
    </div>
  );
}
