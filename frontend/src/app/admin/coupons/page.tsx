"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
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
  usedCount: number;
  isActive: boolean;
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<CouponRow[]>([]);
  const [code, setCode] = useState("");
  const [discountType, setDiscountType] = useState("PERCENTAGE");
  const [discountValue, setDiscountValue] = useState("10");
  const [deleteTarget, setDeleteTarget] = useState<CouponRow | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const res = await apiRequest<ApiResponse<{ items: CouponRow[] }>>(
        "/admin/coupons"
      );
      setCoupons(res.data?.items ?? []);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Load failed");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const now = new Date();
    const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    try {
      await apiRequest("/admin/coupons", {
        method: "POST",
        body: JSON.stringify({
          code,
          discountType,
          discountValue: Number(discountValue),
          startsAt: now.toISOString(),
          expiresAt: nextMonth.toISOString(),
        }),
      });
      setCode("");
      await load();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Create failed");
    }
  }

  return (
    <AdminShell title="Coupons & Promotions">
      <div className="space-y-5">
        <form
          onSubmit={handleCreate}
          className={`${adminFormCardClass} grid items-end gap-3 sm:grid-cols-4`}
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
              className={adminInputClass}
            />
          </div>
          <button
            type="submit"
            className={adminPrimaryButtonClass}
          >
            Create Coupon
          </button>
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
                <th className="p-3.5">Used Count</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {coupons.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-5 text-slate-500">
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
                      {c.usedCount}
                    </td>
                    <td className="p-3.5 text-right">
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
          await apiRequest(`/admin/coupons/${deleteTarget.id}`, {
            method: "DELETE",
          });
          setDeleteTarget(null);
          await load();
        }}
      />
    </AdminShell>
  );
}
