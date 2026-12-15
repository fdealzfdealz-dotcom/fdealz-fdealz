"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { TrashIcon } from "@/components/admin/AdminActionIcons";
import {
  AdminNotice,
  AdminTable,
  StatusPill,
} from "@/components/admin/AdminList";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminIconDangerButtonClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
  adminSelectClass,
} from "@/components/admin/formStyles";
import { useAdminList } from "@/components/admin/useAdminList";
import { Stars } from "@/components/reviews/Stars";
import { apiRequest, productService } from "@/services";
import type { ProductDetail } from "@/types";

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
  const [showAddForm, setShowAddForm] = useState(false);
  const [products, setProducts] = useState<ProductDetail[]>([]);
  const [productId, setProductId] = useState("");
  const [reviewerName, setReviewerName] = useState("");
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [reviewStatus, setReviewStatus] = useState<"APPROVED" | "PENDING">(
    "APPROVED"
  );
  const [isVerifiedPurchase, setIsVerifiedPurchase] = useState(true);
  const list = useAdminList<AdminReviewRow>("/admin/reviews", { status });

  useEffect(() => {
    productService
      .listAdmin({ limit: 100 })
      .then((res) => setProducts(res.data?.items ?? []))
      .catch(() => undefined);
  }, []);

  function openAddForm() {
    setProductId(products[0]?.id ?? "");
    setReviewerName("");
    setRating(5);
    setTitle("");
    setComment("");
    setReviewStatus("APPROVED");
    setIsVerifiedPurchase(true);
    setShowAddForm(true);
  }

  async function handleCreateReview(e: FormEvent) {
    e.preventDefault();
    if (!productId) return;
    const saved = await list.act(
      () =>
        apiRequest("/admin/reviews", {
          method: "POST",
          body: JSON.stringify({
            productId,
            reviewerName: reviewerName.trim() || undefined,
            rating,
            title: title.trim() || undefined,
            comment: comment.trim() || undefined,
            isVerifiedPurchase,
            status: reviewStatus,
          }),
        }),
      "Review added."
    );
    if (saved) setShowAddForm(false);
  }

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
        <div className="flex items-center gap-2">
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
          <button
            type="button"
            onClick={openAddForm}
            className={adminPrimaryButtonClass}
          >
            + Add Review
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        <AdminNotice error={list.error} notice={list.notice} />

        {showAddForm ? (
          <form
            onSubmit={handleCreateReview}
            className={`${adminFormCardClass} border-teal-200`}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900">
                Add Product Review
              </h2>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className={adminSecondaryButtonClass}
              >
                Cancel
              </button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label htmlFor="review-product" className={adminFormLabelClass}>
                  Product *
                </label>
                <select
                  id="review-product"
                  required
                  value={productId}
                  onChange={(e) => setProductId(e.target.value)}
                  className={adminSelectClass}
                >
                  <option value="">Select a product...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku} — {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="review-customer" className={adminFormLabelClass}>
                  Customer Name
                </label>
                <input
                  id="review-customer"
                  type="text"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="e.g. Ramesh Kumar (default: Verified Customer)"
                  className={adminInputClass}
                />
              </div>

              <div>
                <span className={adminFormLabelClass}>Rating *</span>
                <div className="flex h-9 items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
                      className={`text-xl leading-none transition ${
                        star <= rating
                          ? "text-amber-500"
                          : "text-slate-300 hover:text-amber-300"
                      }`}
                    >
                      ★
                    </button>
                  ))}
                  <span className="ml-2 text-xs font-semibold text-slate-600">
                    {rating} / 5
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="review-title" className={adminFormLabelClass}>
                  Review Title
                </label>
                <input
                  id="review-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Solid build & fast delivery"
                  className={adminInputClass}
                />
              </div>

              <div>
                <label htmlFor="review-status" className={adminFormLabelClass}>
                  Status
                </label>
                <select
                  id="review-status"
                  value={reviewStatus}
                  onChange={(e) =>
                    setReviewStatus(e.target.value as "APPROVED" | "PENDING")
                  }
                  className={adminSelectClass}
                >
                  <option value="APPROVED">Approved (Show immediately)</option>
                  <option value="PENDING">Pending Approval</option>
                </select>
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="review-comment" className={adminFormLabelClass}>
                  Comment
                </label>
                <textarea
                  id="review-comment"
                  rows={3}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Write customer feedback..."
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-teal-600 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={isVerifiedPurchase}
                    onChange={(e) => setIsVerifiedPurchase(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                  />
                  <span>Mark as Verified Purchase (&ldquo;Bought this&rdquo;)</span>
                </label>
              </div>
            </div>

            <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
              <button
                type="submit"
                disabled={list.busy || !productId}
                className={adminPrimaryButtonClass}
              >
                {list.busy ? "Saving..." : "Save Review"}
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className={adminSecondaryButtonClass}
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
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
        )}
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
