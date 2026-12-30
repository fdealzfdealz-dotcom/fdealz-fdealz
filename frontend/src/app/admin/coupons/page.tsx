"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
  adminSelectClass,
} from "@/components/admin/formStyles";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";
import { formatINR } from "@/utils";
import { formatDate } from "@/utils/format";

interface CouponRules {
  firstOrderOnly?: boolean;
  productIds?: string[];
  categoryIds?: string[];
  customerIds?: string[];
  isAutomatic?: boolean;
  buyX?: number;
  getY?: number;
  isArchived?: boolean;
}

interface CouponRow {
  id: string;
  code: string;
  description?: string | null;
  discountType: string;
  discountValue: string;
  minOrderAmount: string | null;
  maxDiscountAmount?: string | null;
  usageLimit?: number | null;
  usageLimitPerUser?: number | null;
  startsAt?: string;
  expiresAt: string;
  usedCount: number;
  isActive: boolean;
  isPublic: boolean;
  rules?: CouponRules;
  performance?: {
    orders: number;
    generatedRevenue: string;
    totalDiscountUtilized: string;
  };
}

interface UsageDetail {
  coupon: CouponRow;
  orders: Array<{
    id: string;
    orderNumber: string;
    grandTotal: string;
    discountTotal: string;
    placedAt: string;
    status: string;
    guestEmail: string | null;
    user: { email: string; firstName: string | null; lastName: string | null } | null;
  }>;
}

function toDateInput(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

function defaultExpiry(): string {
  return toDateInput(new Date(Date.now() + 30 * 24 * 60 * 60 * 1000));
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [products, setProducts] = useState<Array<{ id: string; name: string; sku: string }>>([]);
  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [customers, setCustomers] = useState<Array<{ id: string; email: string; firstName: string | null }>>([]);

  const [code, setCode] = useState("");
  const [description, setDescription] = useState("");
  const [discountType, setDiscountType] = useState("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrder, setMinOrder] = useState("");
  const [maxDiscount, setMaxDiscount] = useState("");
  const [usageLimit, setUsageLimit] = useState("");
  const [usageLimitPerUser, setUsageLimitPerUser] = useState("");
  const [startsOn, setStartsOn] = useState(() => toDateInput(new Date()));
  const [expiresOn, setExpiresOn] = useState(defaultExpiry);
  const [isPublic, setIsPublic] = useState(true);

  const [firstOrderOnly, setFirstOrderOnly] = useState(false);
  const [isAutomatic, setIsAutomatic] = useState(false);
  const [buyX, setBuyX] = useState("");
  const [getY, setGetY] = useState("");
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [selectedCustomerIds, setSelectedCustomerIds] = useState<string[]>([]);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [statusFilter, setStatusFilter] = useState<
    "all" | "active" | "inactive" | "expired" | "archived"
  >("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CouponRow | null>(null);
  const [usageHistory, setUsageHistory] = useState<UsageDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<ApiResponse<{ items: CouponRow[] }>>(
        "/admin/coupons?limit=100"
      );
      setCoupons(res.data?.items ?? []);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Load failed");
    }
  }, []);

  useEffect(() => {
    void load();
    apiRequest<ApiResponse<{ items: Array<{ id: string; name: string; sku: string }> }>>(
      "/admin/products?limit=100"
    )
      .then((r) => setProducts(r.data?.items ?? []))
      .catch(() => {});
    apiRequest<ApiResponse<Array<{ id: string; name: string }>>>("/categories")
      .then((r) => setCategories(Array.isArray(r.data) ? r.data : []))
      .catch(() => {});
    apiRequest<ApiResponse<{ items: Array<{ id: string; email: string; firstName: string | null }> }>>(
      "/admin/customers?limit=100"
    )
      .then((r) => setCustomers(r.data?.items ?? []))
      .catch(() => {});
  }, [load]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const rules: CouponRules = {
      firstOrderOnly,
      isAutomatic,
      ...(buyX.trim() && Number(buyX) > 0 && { buyX: Number(buyX) }),
      ...(getY.trim() && Number(getY) > 0 && { getY: Number(getY) }),
      ...(selectedProductIds.length > 0 && { productIds: selectedProductIds }),
      ...(selectedCategoryIds.length > 0 && { categoryIds: selectedCategoryIds }),
      ...(selectedCustomerIds.length > 0 && { customerIds: selectedCustomerIds }),
    };

    try {
      await apiRequest(
        editingId ? `/admin/coupons/${editingId}` : "/admin/coupons",
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify({
            code,
            description: description.trim() || null,
            discountType,
            discountValue: Number(discountValue),
            minOrderAmount: minOrder,
            maxDiscountAmount: maxDiscount,
            usageLimit: usageLimit || null,
            usageLimitPerUser: usageLimitPerUser || null,
            isPublic,
            startsAt: new Date(`${startsOn}T00:00:00`).toISOString(),
            expiresAt: new Date(`${expiresOn}T23:59:59`).toISOString(),
            rules,
          }),
        }
      );
      resetForm();
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Save failed");
    }
  }

  function resetForm() {
    setEditingId(null);
    setCode("");
    setDescription("");
    setDiscountType("PERCENTAGE");
    setDiscountValue("10");
    setMinOrder("");
    setMaxDiscount("");
    setUsageLimit("");
    setUsageLimitPerUser("");
    setStartsOn(toDateInput(new Date()));
    setExpiresOn(defaultExpiry());
    setIsPublic(true);
    setFirstOrderOnly(false);
    setIsAutomatic(false);
    setBuyX("");
    setGetY("");
    setSelectedProductIds([]);
    setSelectedCategoryIds([]);
    setSelectedCustomerIds([]);
  }

  function openEdit(coupon: CouponRow) {
    setEditingId(coupon.id);
    setCode(coupon.code);
    setDescription(coupon.description ?? "");
    setDiscountType(coupon.discountType);
    setDiscountValue(String(Number(coupon.discountValue)));
    setMinOrder(coupon.minOrderAmount ? String(Number(coupon.minOrderAmount)) : "");
    setMaxDiscount(coupon.maxDiscountAmount ? String(Number(coupon.maxDiscountAmount)) : "");
    setUsageLimit(coupon.usageLimit ? String(coupon.usageLimit) : "");
    setUsageLimitPerUser(coupon.usageLimitPerUser ? String(coupon.usageLimitPerUser) : "");
    setStartsOn(coupon.startsAt ? toDateInput(new Date(coupon.startsAt)) : toDateInput(new Date()));
    setExpiresOn(toDateInput(new Date(coupon.expiresAt)));
    setIsPublic(coupon.isPublic);
    setFirstOrderOnly(Boolean(coupon.rules?.firstOrderOnly));
    setIsAutomatic(Boolean(coupon.rules?.isAutomatic));
    setBuyX(coupon.rules?.buyX ? String(coupon.rules.buyX) : "");
    setGetY(coupon.rules?.getY ? String(coupon.rules.getY) : "");
    setSelectedProductIds(coupon.rules?.productIds ?? []);
    setSelectedCategoryIds(coupon.rules?.categoryIds ?? []);
    setSelectedCustomerIds(coupon.rules?.customerIds ?? []);
    setShowAdvanced(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleToggle(coupon: CouponRow) {
    setError(null);
    try {
      await apiRequest(`/admin/coupons/${coupon.id}`, {
        method: "PATCH",
        body: JSON.stringify({ isActive: !coupon.isActive }),
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Update failed");
    }
  }

  async function handleArchive(coupon: CouponRow) {
    setError(null);
    const nextArchived = !coupon.rules?.isArchived;
    try {
      await apiRequest(`/admin/coupons/${coupon.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          isActive: nextArchived ? false : coupon.isActive,
          rules: { ...(coupon.rules ?? {}), isArchived: nextArchived },
        }),
      });
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Archive failed");
    }
  }

  async function openUsageHistory(coupon: CouponRow) {
    setError(null);
    try {
      const res = await apiRequest<ApiResponse<UsageDetail>>(
        `/admin/coupons/${coupon.id}/usages`
      );
      setUsageHistory(res.data ?? null);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load usage history");
    }
  }

  const nowMs = Date.now();
  function getStatusBadge(c: CouponRow) {
    if (c.rules?.isArchived) return { label: "Archived", cls: "bg-slate-200 text-slate-700" };
    if (new Date(c.expiresAt).getTime() < nowMs)
      return { label: "Expired", cls: "bg-red-50 text-red-700" };
    if (!c.isActive) return { label: "Inactive", cls: "bg-amber-50 text-amber-700" };
    return { label: "Active", cls: "bg-emerald-50 text-emerald-700" };
  }

  const filteredCoupons = coupons.filter((c) => {
    const expired = new Date(c.expiresAt).getTime() < nowMs;
    const archived = Boolean(c.rules?.isArchived);
    if (statusFilter === "archived") return archived;
    if (statusFilter === "expired") return !archived && expired;
    if (statusFilter === "active") return !archived && !expired && c.isActive;
    if (statusFilter === "inactive") return !archived && !expired && !c.isActive;
    return true;
  });

  const totalRevenue = coupons.reduce(
    (s, c) => s + Number(c.performance?.generatedRevenue ?? 0),
    0
  );
  const totalDiscountUtilized = coupons.reduce(
    (s, c) => s + Number(c.performance?.totalDiscountUtilized ?? 0),
    0
  );
  const activeCount = coupons.filter(
    (c) => !c.rules?.isArchived && c.isActive && new Date(c.expiresAt).getTime() >= nowMs
  ).length;
  const expiredCount = coupons.filter(
    (c) => !c.rules?.isArchived && new Date(c.expiresAt).getTime() < nowMs
  ).length;

  return (
    <AdminShell
      title="Coupons & Promotions"
      headerFilter={
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(
              e.target.value as "all" | "active" | "inactive" | "expired" | "archived"
            )
          }
          className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="expired">Expired</option>
          <option value="archived">Archived</option>
        </select>
      }
    >
      <div className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Active Coupons</p>
            <p className="mt-1 text-xl font-bold text-emerald-700">{activeCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Expired Coupons</p>
            <p className="mt-1 text-xl font-bold text-red-600">{expiredCount}</p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Generated Revenue</p>
            <p className="mt-1 font-mono text-xl font-bold text-slate-900">
              {formatINR(totalRevenue)}
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-xs text-slate-500">Total Discount Utilized</p>
            <p className="mt-1 font-mono text-xl font-bold text-amber-700">
              {formatINR(totalDiscountUtilized)}
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className={`${adminFormCardClass} space-y-4`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-900">
              {editingId ? "Edit Coupon / Offer" : "Create Coupon / Promotional Offer"}
            </h2>
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="text-xs font-semibold text-teal-700 hover:underline"
            >
              {showAdvanced ? "Hide Advanced Rules" : "Show Targeting, Limits & BOGO Rules"}
            </button>
          </div>

          <div className="grid items-end gap-3 sm:grid-cols-4">
            <div>
              <label className={adminFormLabelClass}>Coupon Code *</label>
              <input
                type="text"
                required
                placeholder="e.g. SAVE10"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className={`${adminInputClass} font-mono uppercase`}
              />
            </div>
            <div>
              <label className={adminFormLabelClass}>Discount Type</label>
              <select
                value={discountType}
                onChange={(e) => setDiscountType(e.target.value)}
                className={adminSelectClass}
              >
                <option value="PERCENTAGE">Percentage (%)</option>
                <option value="FIXED_AMOUNT">Fixed Amount (₹)</option>
                <option value="FREE_SHIPPING">Free Shipping</option>
              </select>
            </div>
            <div>
              <label className={adminFormLabelClass}>Discount Value *</label>
              <input
                type="number"
                required
                value={discountValue}
                onChange={(e) => setDiscountValue(e.target.value)}
                min={0}
                step="any"
                className={adminInputClass}
              />
            </div>
            <div>
              <label className={adminFormLabelClass}>Max Discount (₹)</label>
              <input
                type="number"
                min={0}
                step="any"
                placeholder="No cap"
                value={maxDiscount}
                onChange={(e) => setMaxDiscount(e.target.value)}
                className={adminInputClass}
              />
            </div>
            <div>
              <label className={adminFormLabelClass}>Minimum Order (₹)</label>
              <input
                type="number"
                min={0}
                step="any"
                placeholder="No minimum"
                value={minOrder}
                onChange={(e) => setMinOrder(e.target.value)}
                className={adminInputClass}
              />
            </div>
            <div>
              <label className={adminFormLabelClass}>Start Date *</label>
              <input
                type="date"
                required
                value={startsOn}
                onChange={(e) => setStartsOn(e.target.value)}
                className={adminInputClass}
              />
            </div>
            <div>
              <label className={adminFormLabelClass}>Expiry Date *</label>
              <input
                type="date"
                required
                value={expiresOn}
                onChange={(e) => setExpiresOn(e.target.value)}
                className={adminInputClass}
              />
            </div>
            <div>
              <label className={adminFormLabelClass}>Description</label>
              <input
                type="text"
                placeholder="Optional internal / cart note"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={adminInputClass}
              />
            </div>
          </div>

          {showAdvanced && (
            <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5">
              <div className="grid gap-3 sm:grid-cols-4">
                <div>
                  <label className={adminFormLabelClass}>Total Usage Limit</label>
                  <input
                    type="number"
                    min={1}
                    placeholder="Unlimited"
                    value={usageLimit}
                    onChange={(e) => setUsageLimit(e.target.value)}
                    className={adminInputClass}
                  />
                </div>
                <div>
                  <label className={adminFormLabelClass}>Per-Customer Limit</label>
                  <input
                    type="number"
                    min={1}
                    placeholder="Unlimited"
                    value={usageLimitPerUser}
                    onChange={(e) => setUsageLimitPerUser(e.target.value)}
                    className={adminInputClass}
                  />
                </div>
                <div>
                  <label className={adminFormLabelClass}>Buy X Qty (BOGO)</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="e.g. 2"
                    value={buyX}
                    onChange={(e) => setBuyX(e.target.value)}
                    className={adminInputClass}
                  />
                </div>
                <div>
                  <label className={adminFormLabelClass}>Get Y Free (BOGO)</label>
                  <input
                    type="number"
                    min={0}
                    placeholder="e.g. 1"
                    value={getY}
                    onChange={(e) => setGetY(e.target.value)}
                    className={adminInputClass}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-4 text-xs font-medium text-slate-700">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={firstOrderOnly}
                    onChange={(e) => setFirstOrderOnly(e.target.checked)}
                  />
                  First-order-only coupon
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isAutomatic}
                    onChange={(e) => setIsAutomatic(e.target.checked)}
                  />
                  Automatic discount (applies at cart/checkout without typing code)
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={isPublic}
                    onChange={(e) => setIsPublic(e.target.checked)}
                  />
                  Show in cart coupon list
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className={adminFormLabelClass}>
                    Product-Specific ({selectedProductIds.length} selected)
                  </label>
                  <select
                    multiple
                    value={selectedProductIds}
                    onChange={(e) =>
                      setSelectedProductIds(
                        Array.from(e.target.selectedOptions, (o) => o.value)
                      )
                    }
                    className={`${adminInputClass} h-24`}
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.sku} · {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={adminFormLabelClass}>
                    Category-Specific ({selectedCategoryIds.length} selected)
                  </label>
                  <select
                    multiple
                    value={selectedCategoryIds}
                    onChange={(e) =>
                      setSelectedCategoryIds(
                        Array.from(e.target.selectedOptions, (o) => o.value)
                      )
                    }
                    className={`${adminInputClass} h-24`}
                  >
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={adminFormLabelClass}>
                    Customer-Specific ({selectedCustomerIds.length} selected)
                  </label>
                  <select
                    multiple
                    value={selectedCustomerIds}
                    onChange={(e) =>
                      setSelectedCustomerIds(
                        Array.from(e.target.selectedOptions, (o) => o.value)
                      )
                    }
                    className={`${adminInputClass} h-24`}
                  >
                    {customers.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.email} {c.firstName ? `(${c.firstName})` : ""}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          <div className="flex gap-2">
            <button type="submit" className={adminPrimaryButtonClass}>
              {editingId ? "Save Coupon" : "Create Coupon"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className={adminSecondaryButtonClass}
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {usageHistory && (
          <div className="rounded-xl border border-teal-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 className="text-sm font-bold text-slate-900">
                Usage History: <span className="font-mono">{usageHistory.coupon.code}</span>
              </h3>
              <button
                type="button"
                onClick={() => setUsageHistory(null)}
                className={adminSecondaryButtonClass}
              >
                Close
              </button>
            </div>
            {usageHistory.orders.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No orders have used this coupon yet.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                    <tr>
                      <th className="p-2.5">Order</th>
                      <th className="p-2.5">Customer</th>
                      <th className="p-2.5">Discount Utilized</th>
                      <th className="p-2.5">Order Total</th>
                      <th className="p-2.5">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {usageHistory.orders.map((o) => (
                      <tr key={o.id}>
                        <td className="p-2.5 font-mono font-semibold text-slate-900">
                          {o.orderNumber}
                        </td>
                        <td className="p-2.5 text-slate-700">
                          {o.user?.email ?? o.guestEmail ?? "Guest"}
                        </td>
                        <td className="p-2.5 font-mono font-semibold text-emerald-700">
                          {formatINR(o.discountTotal)}
                        </td>
                        <td className="p-2.5 font-mono text-slate-900">
                          {formatINR(o.grandTotal)}
                        </td>
                        <td className="p-2.5 text-slate-500">{formatDate(o.placedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-3.5">Code / Rules</th>
                <th className="p-3.5">Offer</th>
                <th className="p-3.5">Validity</th>
                <th className="p-3.5">Usage</th>
                <th className="p-3.5">Performance</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredCoupons.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-5 text-slate-500">
                    No coupons found.
                  </td>
                </tr>
              ) : (
                filteredCoupons.map((c) => {
                  const badge = getStatusBadge(c);
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5">
                        <span className="font-mono font-bold text-slate-900">
                          {c.code}
                        </span>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {c.rules?.isAutomatic && (
                            <span className="rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-800">
                              Auto
                            </span>
                          )}
                          {c.rules?.firstOrderOnly && (
                            <span className="rounded bg-sky-50 px-1.5 py-0.5 text-[10px] font-semibold text-sky-800">
                              1st Order
                            </span>
                          )}
                          {c.rules?.buyX && c.rules?.getY ? (
                            <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              Buy {c.rules.buyX} Get {c.rules.getY}
                            </span>
                          ) : null}
                        </div>
                      </td>
                      <td className="p-3.5 text-xs text-slate-700">
                        <div className="font-semibold">
                          {c.discountType === "PERCENTAGE"
                            ? `${Number(c.discountValue)}% OFF`
                            : c.discountType === "FIXED_AMOUNT"
                              ? `${formatINR(c.discountValue)} OFF`
                              : "Free Shipping"}
                        </div>
                        {c.minOrderAmount && (
                          <div className="text-[11px] text-slate-500">
                            Min {formatINR(c.minOrderAmount)}
                          </div>
                        )}
                      </td>
                      <td className="p-3.5 text-xs text-slate-600">
                        {new Date(c.expiresAt).toLocaleDateString("en-IN")}
                      </td>
                      <td className="p-3.5 font-mono text-xs text-slate-700">
                        {c.usedCount}
                        {c.usageLimit ? ` / ${c.usageLimit}` : ""}
                      </td>
                      <td className="p-3.5 text-xs text-slate-700">
                        <div className="font-mono font-semibold">
                          Rev: {formatINR(c.performance?.generatedRevenue ?? 0)}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Disc: {formatINR(c.performance?.totalDiscountUtilized ?? 0)} (
                          {c.performance?.orders ?? 0} orders)
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.cls}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="space-x-1 whitespace-nowrap p-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => void openUsageHistory(c)}
                          className="rounded border border-teal-200 bg-teal-50 px-2 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100"
                        >
                          Usages
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(c)}
                          className="rounded border border-slate-200 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleToggle(c)}
                          className="rounded border border-slate-200 px-2 py-1 text-xs text-slate-700 hover:bg-slate-50"
                        >
                          {c.isActive ? "Disable" : "Enable"}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleArchive(c)}
                          className="rounded border border-amber-200 px-2 py-1 text-xs text-amber-700 hover:bg-amber-50"
                        >
                          {c.rules?.isArchived ? "Unarchive" : "Archive"}
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(c)}
                          className="rounded border border-red-200 px-2 py-1 text-xs text-red-600 hover:bg-red-50"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Coupon"
        description={`Delete coupon ${deleteTarget?.code ?? ""}?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          if (!deleteTarget) return;
          setError(null);
          try {
            await apiRequest(`/admin/coupons/${deleteTarget.id}`, {
              method: "DELETE",
            });
            if (editingId === deleteTarget.id) resetForm();
            await load();
          } catch (err) {
            setError(
              err instanceof ApiClientError ? err.message : "Delete failed"
            );
          } finally {
            setDeleteTarget(null);
          }
        }}
      />
    </AdminShell>
  );
}
