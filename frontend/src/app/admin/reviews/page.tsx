"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

interface AdminReviewRow {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  isVerifiedPurchase: boolean;
  status: string;
  product: { name: string };
  user: { firstName: string | null; lastName: string | null };
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<AdminReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReviews = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<ApiResponse<{ items: AdminReviewRow[] }>>(
        "/admin/reviews?limit=100"
      );
      setReviews(res.data?.items ?? []);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load reviews"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReviews();
  }, [loadReviews]);

  async function moderate(id: string, status: "APPROVED" | "REJECTED") {
    setError(null);
    try {
      await apiRequest(`/admin/reviews/${id}/moderate`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await loadReviews();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Moderation failed"
      );
    }
  }

  return (
    <AdminShell title="Review Moderation">
      <div className="space-y-5">

        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <p className="p-5 text-sm text-slate-500">Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No reviews to moderate.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5">Product</th>
                  <th className="p-3.5">Rating</th>
                  <th className="p-3.5">Comment</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reviews.map((rev) => (
                  <tr key={rev.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-semibold text-slate-900">
                      {rev.product.name}
                      {rev.isVerifiedPurchase && (
                        <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] text-emerald-700">
                          Verified
                        </span>
                      )}
                    </td>
                    <td className="p-3.5 font-mono text-xs font-semibold text-slate-800">
                      {rev.rating}/5
                    </td>
                    <td className="p-3.5 text-xs text-slate-600">
                      {rev.comment ?? "—"}
                    </td>
                    <td className="p-3.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {rev.status}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => moderate(rev.id, "APPROVED")}
                          className="rounded border border-emerald-200 px-2.5 py-1 text-xs text-emerald-700 hover:bg-emerald-50"
                        >
                          Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => moderate(rev.id, "REJECTED")}
                          className="rounded border border-red-200 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50"
                        >
                          Reject
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
