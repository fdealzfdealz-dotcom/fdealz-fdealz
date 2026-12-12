"use client";

import Link from "next/link";
import { useState } from "react";
import { ReviewForm } from "@/components/reviews/ReviewForm";
import { Stars } from "@/components/reviews/Stars";
import { ApiClientError, customerService } from "@/services";
import type { CustomerReview } from "@/services/customerService";

const STATUS_TEXT: Record<string, string> = {
  PENDING: "Waiting for approval",
  APPROVED: "Shown on the product page",
  REJECTED: "Not published",
};

/** The customer's reviews, each of which can be changed or deleted. */
export function MyReviews({
  reviews,
  onChange,
}: {
  reviews: CustomerReview[];
  onChange: (reviews: CustomerReview[]) => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function reload() {
    const { data } = await customerService.listReviews();
    onChange(data ?? []);
  }

  async function handleDelete(review: CustomerReview) {
    if (!window.confirm(`Delete your review of "${review.product.name}"?`)) return;
    setError(null);
    try {
      await customerService.deleteReview(review.id);
      await reload();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "The review could not be deleted. Please try again."
      );
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-bold text-slate-900">My Reviews</h2>
        <p className="text-xs text-slate-500">
          To write a new one, open a delivered order.
        </p>
      </div>
      {error && (
        <p role="alert" className="alert-error">
          {error}
        </p>
      )}
      {reviews.length === 0 && (
        <p className="text-sm text-slate-600">
          You have not reviewed a product yet.
        </p>
      )}
      {reviews.map((review) => (
        <article
          key={review.id}
          className="rounded-2xl border border-slate-200 p-4 text-sm"
        >
          <Link
            href={`/products/${review.product.slug}`}
            className="font-semibold text-slate-900 hover:text-teal-700"
          >
            {review.product.name}
          </Link>
          {editingId === review.id ? (
            <div className="mt-3">
              <ReviewForm
                productId={review.product.id}
                review={review}
                onCancel={() => setEditingId(null)}
                onSaved={() => {
                  setEditingId(null);
                  void reload().catch(() => undefined);
                }}
              />
            </div>
          ) : (
            <>
              <p className="mt-1.5 flex flex-wrap items-center gap-2">
                <Stars rating={review.rating} />
                <span className="text-xs text-slate-500">
                  {STATUS_TEXT[review.status] ?? review.status}
                </span>
              </p>
              {review.title && (
                <p className="mt-1.5 font-semibold text-slate-800">
                  {review.title}
                </p>
              )}
              {review.comment && (
                <p className="mt-1 whitespace-pre-line break-words text-slate-600">
                  {review.comment}
                </p>
              )}
              <div className="mt-3 flex gap-4 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setEditingId(review.id)}
                  className="text-teal-700 hover:text-teal-900"
                >
                  Edit
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(review)}
                  className="text-red-600 hover:text-red-800"
                >
                  Delete
                </button>
              </div>
            </>
          )}
        </article>
      ))}
    </div>
  );
}
