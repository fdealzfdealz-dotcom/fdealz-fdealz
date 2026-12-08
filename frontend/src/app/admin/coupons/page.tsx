"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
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
          className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-sm"
        >
          <input
            type="text"
            required
            placeholder="Code (e.g. SAVE10)"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            className="rounded border border-slate-300 px-3 py-2 font-mono uppercase"
          />
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value)}
            className="rounded border border-slate-300 px-3 py-2"
          >
            <option value="PERCENTAGE">Percentage</option>
            <option value="FIXED_AMOUNT">Fixed Amount</option>
            <option value="FREE_SHIPPING">Free Shipping</option>
          </select>
          <input
            type="number"
            required
            placeholder="Value"
            value={discountValue}
            onChange={(e) => setDiscountValue(e.target.value)}
            className="w-28 rounded border border-slate-300 px-3 py-2"
          />
          <button
            type="submit"
            className="rounded bg-slate-900 px-4 py-2 font-medium text-white"
          >
            Create Coupon
          </button>
        </form>

        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          {coupons.map((c) => (
            <div
              key={c.id}
              className="flex items-center justify-between rounded-lg border border-slate-200 p-3 text-sm"
            >
              <div>
                <span className="font-mono font-bold">{c.code}</span>
                <span className="ml-2 text-xs text-slate-500">
                  {c.discountType} ({c.discountValue}) · Used: {c.usedCount}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(c)}
                className="rounded border border-red-200 px-2.5 py-1 text-xs text-red-600"
              >
                Delete
              </button>
            </div>
          ))}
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
