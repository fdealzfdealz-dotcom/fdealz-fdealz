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

interface CouponRow {
  id: string;
  code: string;
  discountType: string;
  discountValue: string;
  minOrderAmount: string | null;
  expiresAt: string;
  usedCount: number;
  isActive: boolean;
  isPublic: boolean;
}

/** "YYYY-MM-DD" for a date input, in the admin's own time zone. */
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
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("10");
  const [minOrder, setMinOrder] = useState("");
  const [expiresOn, setExpiresOn] = useState(defaultExpiry);
  const [isPublic, setIsPublic] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CouponRow | null>(null);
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
  }, [load]);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      await apiRequest(
        editingId ? `/admin/coupons/${editingId}` : "/admin/coupons",
        {
          method: editingId ? "PATCH" : "POST",
          body: JSON.stringify({
            code,
            discountType,
            discountValue: Number(discountValue),
            minOrderAmount: minOrder,
            isPublic,
            // Valid until the end of the chosen day
            expiresAt: new Date(`${expiresOn}T23:59:59`).toISOString(),
            ...(editingId ? {} : { startsAt: new Date().toISOString() }),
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
    setDiscountType("PERCENTAGE");
    setDiscountValue("10");
    setMinOrder("");
    setExpiresOn(defaultExpiry());
    setIsPublic(true);
  }

  function openEdit(coupon: CouponRow) {
    setEditingId(coupon.id);
    setCode(coupon.code);
    setDiscountType(coupon.discountType);
    setDiscountValue(String(Number(coupon.discountValue)));
    setMinOrder(
      coupon.minOrderAmount ? String(Number(coupon.minOrderAmount)) : ""
    );
    setExpiresOn(toDateInput(new Date(coupon.expiresAt)));
    setIsPublic(coupon.isPublic);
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

  return (
    <AdminShell title="Coupons & Promotions">
      <div className="space-y-5">
        <form
          onSubmit={handleSave}
          className={`${adminFormCardClass} grid items-end gap-3 sm:grid-cols-3`}
        >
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
              <option value="PERCENTAGE">Percentage</option>
              <option value="FIXED_AMOUNT">Fixed Amount</option>
              <option value="FREE_SHIPPING">Free Shipping</option>
            </select>
          </div>
          <div>
            <label className={adminFormLabelClass}>Discount Value *</label>
            <input
              type="number"
              required
              placeholder="e.g. 10"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              min={0}
              step="any"
              className={adminInputClass}
            />
          </div>
          <div>
            <label htmlFor="coupon-min" className={adminFormLabelClass}>
              Minimum Order (₹)
            </label>
            <input
              id="coupon-min"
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
            <label htmlFor="coupon-expiry" className={adminFormLabelClass}>
              Valid Until *
            </label>
            <input
              id="coupon-expiry"
              type="date"
              required
              value={expiresOn}
              onChange={(e) => setExpiresOn(e.target.value)}
              className={adminInputClass}
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 sm:order-last sm:col-span-3">
            <input
              type="checkbox"
              checked={isPublic}
              onChange={(e) => setIsPublic(e.target.checked)}
            />
            Show this coupon to all customers in the cart (untick for a private
            code you share yourself)
          </label>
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

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="p-3.5">Code</th>
                <th className="p-3.5">Discount Type</th>
                <th className="p-3.5">Value</th>
                <th className="p-3.5">Valid Until</th>
                <th className="p-3.5">Used Count</th>
                <th className="p-3.5">Shown in Cart</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {coupons.length === 0 ? (
                <tr>
                  <td colSpan={8} className="p-5 text-slate-500">
                    No coupons created yet.
                  </td>
                </tr>
              ) : (
                coupons.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-mono font-bold text-slate-900">
                      {c.code}
                    </td>
                    <td className="p-3.5 text-xs text-slate-600">
                      {c.discountType}
                    </td>
                    <td className="p-3.5 font-mono text-xs font-semibold text-slate-800">
                      {c.discountValue}
                    </td>
                    <td className="p-3.5 text-xs text-slate-600">
                      {new Date(c.expiresAt).toLocaleDateString("en-IN")}
                    </td>
                    <td className="p-3.5 text-xs text-slate-600">
                      {c.usedCount}
                    </td>
                    <td className="p-3.5 text-xs text-slate-600">
                      {c.isPublic ? "Yes" : "No"}
                    </td>
                    <td className="p-3.5 text-xs font-semibold text-slate-700">
                      {c.isActive ? "Active" : "Disabled"}
                    </td>
                    <td className="space-x-1.5 whitespace-nowrap p-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => openEdit(c)}
                        className="rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggle(c)}
                        className="rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50"
                      >
                        {c.isActive ? "Disable" : "Enable"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(c)}
                        className="rounded border border-red-200 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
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
