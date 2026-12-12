"use client";

import Link from "next/link";
import { useState } from "react";
import { TrashIcon } from "@/components/admin/AdminActionIcons";
import {
  AdminNotice,
  AdminTable,
  StatusPill,
} from "@/components/admin/AdminList";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { adminIconDangerButtonClass } from "@/components/admin/formStyles";
import { useAdminList } from "@/components/admin/useAdminList";
import { Stars } from "@/components/reviews/Stars";
import { apiRequest } from "@/services";

interface AdminReviewRow {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  isVerifiedPurchase: boolean;
  status: string;
  product: { name: string; slug: string };
  user: { firstName: string | null; lastName: string | null };
}

export default function AdminReviewsPage() {
  const [status, setStatus] = useState("");
  const [deleting, setDeleting] = useState<AdminReviewRow | null>(null);
  const list = useAdminList<AdminReviewRow>("/admin/reviews", { status });

  function moderate(id: string, next: "APPROVED" | "REJECTED") {
    void list.act(
      () =>
        apiRequest(`/admin/reviews/${id}/moderate`, {
          method: "PATCH",
          body: JSON.stringify({ status: next }),
        }),
      next === "APPROVED"
        ? "Review approved. It is now on the product page."
        : "Review rejected. Customers can't see it."
    );
  }

  function handleDelete() {
    if (!deleting) return;
    const { id } = deleting;
    setDeleting(null);
    void list.act(
      () => apiRequest(`/admin/reviews/${id}`, { method: "DELETE" }),
      "Review deleted."
    );
  }

  return (
    <AdminShell
      title="Reviews"
      headerFilter={
        <select
          aria-label="Filter by status"
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-teal-600 focus:border-teal-700 focus:outline-none"
        >
          <option value="">All Reviews</option>
          <option value="PENDING">Waiting for approval</option>
          <option value="APPROVED">Approved</option>
          <option value="REJECTED">Rejected</option>
        </select>
      }
    >
      <div className="space-y-5">
        <AdminNotice error={list.error} notice={list.notice} />
        <AdminTable
          columns={["Product", "Customer", "Review", "Status", "Actions"]}
          loading={list.loading}
          isEmpty={list.items.length === 0}
          emptyText="No reviews found. Customers can write one once their order is delivered."
          pagination={list.pagination}
          onPage={list.setPage}
        >
          {list.items.map((review) => (
            <tr key={review.id} className="align-top hover:bg-slate-50/70">
              <td className="max-w-[16rem] p-3.5">
                <Link
                  href={`/products/${review.product.slug}`}
                  target="_blank"
                  className="line-clamp-2 font-semibold text-slate-900 hover:text-teal-700"
                >
                  {review.product.name}
                </Link>
              </td>
              <td className="p-3.5 text-xs text-slate-700">
                {[review.user.firstName, review.user.lastName]
                  .filter(Boolean)
                  .join(" ") || "Customer"}
                {review.isVerifiedPurchase && (
                  <span className="block text-emerald-700">Bought this</span>
                )}
              </td>
              <td className="max-w-md p-3.5 text-xs text-slate-700">
                <Stars rating={review.rating} />
                {review.title && (
                  <p className="mt-1 font-semibold text-slate-900">{review.title}</p>
                )}
                {review.comment && (
                  <p className="mt-1 whitespace-pre-line break-words">
                    {review.comment}
                  </p>
                )}
              </td>
              <td className="p-3.5">
                <StatusPill status={review.status} />
              </td>
              <td className="p-3.5">
                <div className="flex justify-end gap-1.5">
                  {review.status !== "APPROVED" && (
                    <button
                      type="button"
                      disabled={list.busy}
                      onClick={() => moderate(review.id, "APPROVED")}
                      className="rounded-lg border border-emerald-200 px-2.5 py-1 text-xs text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
                    >
                      Approve
                    </button>
                  )}
                  {review.status !== "REJECTED" && (
                    <button
                      type="button"
                      disabled={list.busy}
                      onClick={() => moderate(review.id, "REJECTED")}
                      className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  )}
                  <button
                    type="button"
                    title="Delete"
                    aria-label="Delete review"
                    onClick={() => setDeleting(review)}
                    className={adminIconDangerButtonClass}
                  >
                    <TrashIcon />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </AdminTable>
      </div>

      <ConfirmDialog
        open={deleting !== null}
        title="Delete this review?"
        description="It is removed for good. To only hide it, use Reject."
        confirmLabel="Delete"
        onConfirm={handleDelete}
        onCancel={() => setDeleting(null)}
      />
    </AdminShell>
  );
}
