"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Container } from "@/components";
import { Stars } from "@/components/reviews/Stars";
import { apiRequest } from "@/services";
import type { ApiResponse } from "@/types";
import { formatDate } from "@/utils/format";

interface PublicHomeReview {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  isVerifiedPurchase: boolean;
  createdAt: string;
  user: { firstName: string | null; lastName: string | null };
  product: { name: string; slug: string };
}

export function HomeReviewsSection() {
  const [reviews, setReviews] = useState<PublicHomeReview[]>([]);

  useEffect(() => {
    apiRequest<ApiResponse<PublicHomeReview[]>>("/reviews?limit=6")
      .then((res) => setReviews(res.data ?? []))
      .catch(() => setReviews([]));
  }, []);

  if (reviews.length === 0) return null;

  return (
    <section className="border-t border-slate-100 bg-white py-6">
      <Container className="max-w-7xl">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
              Verified Customer Feedback
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
              Customer Reviews
            </h2>
          </div>
          <Link
            href="/products"
            className="rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-800 transition hover:border-teal-600 hover:text-teal-700"
          >
            Browse Products →
          </Link>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {reviews.map((review) => {
            const reviewerName =
              [review.user.firstName, review.user.lastName]
                .filter(Boolean)
                .join(" ") || "Verified Customer";
            return (
              <article
                key={review.id}
                data-reveal
                className="card-glow flex min-w-0 flex-col justify-between rounded-2xl border border-slate-200/90 bg-slate-50/50 p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-400/60 hover:bg-white"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <Stars rating={review.rating} />
                    {review.isVerifiedPurchase && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                        Verified Buyer
                      </span>
                    )}
                  </div>

                  {review.title && (
                    <h3 className="mt-2.5 text-sm font-bold text-slate-900">
                      {review.title}
                    </h3>
                  )}

                  {review.comment && (
                    <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-slate-600">
                      &ldquo;{review.comment}&rdquo;
                    </p>
                  )}
                </div>

                <div className="mt-4 border-t border-slate-200/70 pt-3 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-slate-900">
                      {reviewerName}
                    </span>
                    <span className="text-[11px] text-slate-400">
                      {formatDate(review.createdAt)}
                    </span>
                  </div>
                  <Link
                    href={`/products/${review.product.slug}`}
                    className="mt-1 block truncate text-[11px] font-medium text-teal-700 hover:underline"
                  >
                    {review.product.name}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </Container>
    </section>
  );
}
