"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Container } from "@/components";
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
        "/admin/reviews"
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
    <main className="min-h-screen bg-slate-50 p-6">
      <Container className="max-w-5xl space-y-5">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <Link href="/admin" className="text-xs text-slate-500 hover:underline">
            ← Back to Admin Portal
          </Link>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Review Moderation
          </h1>
        </div>

        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          {loading ? (
            <p className="text-sm text-slate-500">Loading reviews...</p>
          ) : reviews.length === 0 ? (
            <p className="text-sm text-slate-500">No reviews to moderate.</p>
          ) : (
            reviews.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-4 text-sm"
              >
                <div>
                  <p className="font-semibold text-slate-900">
                    {rev.product.name} · {rev.rating}/5 · {rev.status}
                    {rev.isVerifiedPurchase && (
                      <span className="ml-2 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] text-emerald-700">
                        Verified Purchase
                      </span>
                    )}
                  </p>
                  {rev.comment && (
                    <p className="mt-1 text-xs text-slate-600">{rev.comment}</p>
                  )}
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => moderate(rev.id, "APPROVED")}
                    className="rounded border border-emerald-200 px-2.5 py-1 text-xs text-emerald-700"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => moderate(rev.id, "REJECTED")}
                    className="rounded border border-red-200 px-2.5 py-1 text-xs text-red-600"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Container>
    </main>
  );
}
