"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ReviewForm } from "@/components/reviews/ReviewForm";
import { customerService } from "@/services";
import type { CustomerReview } from "@/services/customerService";
import type { OrderDetail } from "@/types/order";
import { returnStatus } from "@/utils/order";
import { ReturnForm } from "./ReturnForm";

/** Reviewing and returning the items of a delivered order. */
export function DeliveredActions({
  order,
  onReturned,
}: {
  order: OrderDetail;
  onReturned: () => void;
}) {
  const [reviews, setReviews] = useState<CustomerReview[] | null>(null);
  const [reviewingId, setReviewingId] = useState<string | null>(null);
  const [returning, setReturning] = useState(false);

  const loadReviews = useCallback(() => {
    customerService
      .listReviews()
      .then(({ data }) => setReviews(data ?? []))
      .catch(() => undefined);
  }, []);

  useEffect(loadReviews, [loadReviews]);

  // Two packs of one product share a single review
  const products = order.items.filter(
    (item, index) =>
      item.productId &&
      order.items.findIndex((i) => i.productId === item.productId) === index
  );
  const returns = order.returnRequests ?? [];
  const returnedUnits = (orderItemId: string) =>
    returns
      .filter((r) => !["REJECTED", "CANCELLED"].includes(r.status))
      .flatMap((r) => r.items)
      .filter((item) => item.orderItemId === orderItemId)
      .reduce((sum, item) => sum + item.quantity, 0);
  const returnable = order.items
    .map((item) => ({ item, left: item.quantity - returnedUnits(item.id) }))
    .filter(({ left }) => left > 0);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-2">
      {reviews && products.length > 0 && (
        <section className="card p-5">
          <h2 className="text-base font-bold text-slate-900">
            How are your products?
          </h2>
          <ul className="mt-3 divide-y divide-slate-100">
            {products.map((item) => {
              const review = reviews.find((r) => r.product.id === item.productId);
              return (
                <li key={item.id} className="py-3 text-sm">
                  <div className="flex items-center justify-between gap-4">
                    <span className="line-clamp-2 text-slate-800">
                      {item.productName}
                    </span>
                    {reviewingId !== item.productId && (
                      <button
                        type="button"
                        onClick={() => setReviewingId(item.productId)}
                        className="flex-shrink-0 text-sm font-semibold text-teal-700 hover:text-teal-900"
                      >
                        {review ? "Edit Review" : "Write a Review"}
                      </button>
                    )}
                  </div>
                  {reviewingId === item.productId && item.productId && (
                    <div className="mt-3">
                      <ReviewForm
                        productId={item.productId}
                        review={review}
                        onCancel={() => setReviewingId(null)}
                        onSaved={() => {
                          setReviewingId(null);
                          loadReviews();
                        }}
                      />
                    </div>
                  )}
                  {review?.status === "PENDING" &&
                    reviewingId !== item.productId && (
                      <p className="mt-1 text-xs text-slate-500">
                        Thank you. Your review will be shown once we approve it.
                      </p>
                    )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className="card p-5 text-sm">
        <h2 className="text-base font-bold text-slate-900">
          Problem with an item?
        </h2>
        {returns.map((ret) => (
          <p key={ret.id} className="mt-2 text-slate-700">
            <span className="font-mono font-semibold">{ret.returnNumber}</span>:{" "}
            {returnStatus(ret)}
          </p>
        ))}
        {returning ? (
          <ReturnForm
            orderId={order.id}
            items={returnable}
            onCancel={() => setReturning(false)}
            onSaved={() => {
              setReturning(false);
              onReturned();
            }}
          />
        ) : (
          returnable.length > 0 && (
            <>
              <p className="mt-2 text-slate-600">
                Read our{" "}
                <Link
                  href="/pages/return-policy"
                  className="font-semibold text-teal-700 hover:text-teal-900"
                >
                  return policy
                </Link>{" "}
                or ask for a return here.
              </p>
              <button
                type="button"
                onClick={() => setReturning(true)}
                className="btn-secondary mt-4"
              >
                Return Items
              </button>
            </>
          )
        )}
      </section>
    </div>
  );
}
