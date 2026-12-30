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
import type { ApiResponse, ProductDetail } from "@/types";
import { formatDate } from "@/utils/format";

interface AdminReviewRow {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  images?: string[] | null;
  moderationNotes?: string | null;
  adminReply?: string | null;
  repliedAt?: string | null;
  isVerifiedPurchase: boolean;
  status: string;
  createdAt?: string;
  product: { name: string; slug: string };
  user: { firstName: string | null; lastName: string | null };
}

interface ProductAnalyticsRow {
  productId: string;
  productName: string;
  productSlug: string;
  sku: string;
  totalReviews: number;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
  verifiedCount: number;
  averageRating: number;
  stars: Record<number, number>;
}

export default function AdminReviewsPage() {
  const [activeTab, setActiveTab] = useState<"reviews" | "analytics">("reviews");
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

  const [replyingTo, setReplyingTo] = useState<AdminReviewRow | null>(null);
  const [replyText, setReplyText] = useState("");
  const [analytics, setAnalytics] = useState<ProductAnalyticsRow[]>([]);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  const list = useAdminList<AdminReviewRow>("/admin/reviews", { status });

  useEffect(() => {
    productService
      .listAdmin({ limit: 100 })
      .then((res) => setProducts(res.data?.items ?? []))
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (activeTab === "analytics") {
      setAnalyticsLoading(true);
      apiRequest<ApiResponse<ProductAnalyticsRow[]>>("/admin/reviews/analytics")
        .then((res) => setAnalytics(res.data ?? []))
        .catch(() => setAnalytics([]))
        .finally(() => setAnalyticsLoading(false));
    }
  }, [activeTab, list.items]);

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

  function moderate(
    id: string,
    next: "APPROVED" | "REJECTED",
    moderationNotes?: string
  ) {
    void list.act(
      () =>
        apiRequest(`/admin/reviews/${id}/moderate`, {
          method: "PATCH",
          body: JSON.stringify({ status: next, moderationNotes }),
        }),
      moderationNotes
        ? "Review marked as spam/inappropriate and hidden."
        : next === "APPROVED"
          ? "Review approved. It is now on the product page."
          : "Review rejected. Customers can't see it."
    );
  }

  async function handleReplySubmit(e: FormEvent) {
    e.preventDefault();
    if (!replyingTo || !replyText.trim()) return;
    const target = replyingTo;
    const ok = await list.act(
      () =>
        apiRequest(`/admin/reviews/${target.id}/reply`, {
          method: "PATCH",
          body: JSON.stringify({ reply: replyText.trim() }),
        }),
      "Store reply saved."
    );
    if (ok) {
      setReplyingTo(null);
      setReplyText("");
    }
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
      title="Ratings & Reviews"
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
            <option value="REJECTED">Rejected / Spam</option>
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
        <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab("reviews")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === "reviews"
                ? "bg-teal-700 text-white"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            Customer Reviews &amp; Moderation
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("analytics")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === "analytics"
                ? "bg-teal-700 text-white"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            Product-Wise Rating Analytics
          </button>
        </div>

        <AdminNotice error={list.error} notice={list.notice} />

        {activeTab === "analytics" ? (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            {analyticsLoading ? (
              <p className="p-5 text-sm text-slate-500">Loading rating analytics...</p>
            ) : analytics.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">No product ratings yet.</p>
            ) : (
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                  <tr>
                    <th className="p-3.5">Product</th>
                    <th className="p-3.5">Avg Rating</th>
                    <th className="p-3.5">Total / Verified</th>
                    <th className="p-3.5">Status Breakdown</th>
                    <th className="p-3.5">Star Distribution (5★ → 1★)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analytics.map((a) => (
                    <tr key={a.productId} className="hover:bg-slate-50/70">
                      <td className="p-3.5">
                        <Link
                          href={`/products/${a.productSlug}`}
                          target="_blank"
                          className="font-semibold text-slate-900 hover:text-teal-700"
                        >
                          {a.productName}
                        </Link>
                        <span className="block font-mono text-[11px] text-slate-500">
                          {a.sku}
                        </span>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-sm font-bold text-slate-900">
                            {a.averageRating}
                          </span>
                          <Stars rating={Math.round(a.averageRating)} />
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className="font-semibold text-slate-900">
                          {a.totalReviews} reviews
                        </span>
                        <span className="block text-[11px] text-emerald-700">
                          {a.verifiedCount} verified
                        </span>
                      </td>
                      <td className="p-3.5 text-[11px]">
                        <span className="text-emerald-700">{a.approvedCount} approved</span> ·{" "}
                        <span className="text-amber-700">{a.pendingCount} pending</span> ·{" "}
                        <span className="text-red-600">{a.rejectedCount} rejected</span>
                      </td>
                      <td className="p-3.5 font-mono text-[11px] text-slate-600">
                        5★:{a.stars[5] ?? 0} · 4★:{a.stars[4] ?? 0} · 3★:{a.stars[3] ?? 0} ·
                        2★:{a.stars[2] ?? 0} · 1★:{a.stars[1] ?? 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        ) : showAddForm ? (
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
              <div>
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
                  <option value="">Select product...</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="review-name" className={adminFormLabelClass}>
                  Reviewer Name
                </label>
                <input
                  id="review-name"
                  type="text"
                  value={reviewerName}
                  onChange={(e) => setReviewerName(e.target.value)}
                  placeholder="e.g. Rajesh K."
                  className={adminInputClass}
                />
              </div>
              <div>
                <label htmlFor="review-rating" className={adminFormLabelClass}>
                  Rating *
                </label>
                <select
                  id="review-rating"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className={adminSelectClass}
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Star{n > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="review-title" className={adminFormLabelClass}>
                  Title
                </label>
                <input
                  id="review-title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Great build quality"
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
                  <option value="APPROVED">Approved (Visible)</option>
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
                  <span>Mark as Verified Purchase</span>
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
          <>
            {replyingTo && (
              <form
                onSubmit={handleReplySubmit}
                className="space-y-3 rounded-xl border border-teal-200 bg-white p-4 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900">
                    Reply to {replyingTo.product.name} review
                  </h3>
                  <button
                    type="button"
                    onClick={() => setReplyingTo(null)}
                    className={adminSecondaryButtonClass}
                  >
                    Close
                  </button>
                </div>
                <textarea
                  rows={2}
                  required
                  placeholder="Write an official store reply..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className={adminInputClass}
                />
                <button
                  type="submit"
                  disabled={list.busy}
                  className={adminPrimaryButtonClass}
                >
                  Save Reply
                </button>
              </form>
            )}

            <AdminTable
              columns={["Product", "Customer", "Review & Photos", "Status", "Actions"]}
              loading={list.loading}
              isEmpty={list.items.length === 0}
              emptyText="No reviews found. Customers can write one once their order is delivered."
              pagination={list.pagination}
              onPage={list.setPage}
            >
              {list.items.map((review) => {
                const imgs = Array.isArray(review.images) ? review.images : [];
                return (
                  <tr key={review.id} className="align-top hover:bg-slate-50/70">
                    <td className="max-w-[14rem] p-3.5">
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
                        <span className="mt-0.5 block text-[11px] font-semibold text-emerald-700">
                          ✓ Verified Purchase
                        </span>
                      )}
                    </td>
                    <td className="max-w-md p-3.5 text-xs text-slate-700">
                      <Stars rating={review.rating} />
                      {review.title && (
                        <p className="mt-1 font-semibold text-slate-900">
                          {review.title}
                        </p>
                      )}
                      {review.comment && (
                        <p className="mt-1 whitespace-pre-line break-words">
                          {review.comment}
                        </p>
                      )}
                      {imgs.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {imgs.map((url, idx) => (
                            <a
                              key={idx}
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              className="block overflow-hidden rounded border border-slate-200"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={url}
                                alt={`Review photo ${idx + 1}`}
                                className="h-10 w-10 object-cover"
                              />
                            </a>
                          ))}
                        </div>
                      )}
                      {review.adminReply && (
                        <div className="mt-2 rounded-lg border border-teal-100 bg-teal-50/70 p-2 text-[11px] text-teal-900">
                          <strong>Store Reply:</strong> {review.adminReply}
                          {review.repliedAt && (
                            <span className="ml-2 text-slate-500">
                              ({formatDate(review.repliedAt)})
                            </span>
                          )}
                        </div>
                      )}
                      {review.moderationNotes && (
                        <p className="mt-1 text-[11px] text-red-600">
                          Moderation: {review.moderationNotes}
                        </p>
                      )}
                    </td>
                    <td className="p-3.5">
                      <StatusPill status={review.status} />
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap justify-end gap-1.5">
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
                          <>
                            <button
                              type="button"
                              disabled={list.busy}
                              onClick={() => moderate(review.id, "REJECTED")}
                              className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                            >
                              Reject
                            </button>
                            <button
                              type="button"
                              disabled={list.busy}
                              onClick={() =>
                                moderate(review.id, "REJECTED", "SPAM / Inappropriate")
                              }
                              className="rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                            >
                              Spam
                            </button>
                          </>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingTo(review);
                            setReplyText(review.adminReply ?? "");
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100"
                        >
                          Reply
                        </button>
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
                );
              })}
            </AdminTable>
          </>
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
