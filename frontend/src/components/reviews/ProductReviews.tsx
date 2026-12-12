"use client";

import { useEffect, useState } from "react";
import { productService } from "@/services";
import type { ProductReview } from "@/services/productService";
import { formatDate } from "@/utils/format";
import { Stars } from "./Stars";

/** Approved reviews of a product. Shows nothing until there is one. */
export function ProductReviews({ slug }: { slug: string }) {
  const [reviews, setReviews] = useState<ProductReview[]>([]);

  useEffect(() => {
    let current = true;
    setReviews([]);
    productService
      .getReviews(slug)
      .then(({ data }) => {
        if (current) setReviews(data ?? []);
      })
      .catch(() => undefined);
    return () => {
      current = false;
    };
  }, [slug]);

  if (reviews.length === 0) return null;

  const average =
    reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;

  return (
    <section className="card p-6">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-lg font-bold text-slate-900">Customer Reviews</h2>
        <span className="flex items-center gap-2 text-sm text-slate-600">
          <Stars rating={Number(average.toFixed(1))} />
          {average.toFixed(1)} · {reviews.length}{" "}
          {reviews.length === 1 ? "review" : "reviews"}
        </span>
      </div>
      <ul className="mt-4 divide-y divide-slate-100">
        {reviews.map((review) => (
          <li key={review.id} className="py-4 text-sm">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <Stars rating={review.rating} />
              {review.title && (
                <span className="font-semibold text-slate-900">
                  {review.title}
                </span>
              )}
            </div>
            {review.comment && (
              <p className="mt-1.5 whitespace-pre-line break-words text-slate-700">
                {review.comment}
              </p>
            )}
            <p className="mt-1.5 text-xs text-slate-500">
              {review.user.firstName ?? "Customer"} · {formatDate(review.createdAt)}
              {review.isVerifiedPurchase && (
                <span className="text-emerald-700"> · Verified purchase</span>
              )}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
