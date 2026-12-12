"use client";

import { useState, type FormEvent } from "react";
import { ApiClientError, customerService } from "@/services";
import type { CustomerReview } from "@/services/customerService";

const RATINGS = [1, 2, 3, 4, 5];

/** Writes a review, or changes the one this customer already wrote. */
export function ReviewForm({
  productId,
  review,
  onSaved,
  onCancel,
}: {
  productId: string;
  review?: CustomerReview;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [title, setTitle] = useState(review?.title ?? "");
  const [comment, setComment] = useState(review?.comment ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (rating === 0) {
      setError("Please choose a star rating.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await customerService.saveReview({ productId, rating, title, comment });
      onSaved();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Your review could not be saved. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {error && (
        <p role="alert" className="alert-error">
          {error}
        </p>
      )}
      <fieldset>
        <legend className="field-label">Your rating</legend>
        <div className="flex gap-1">
          {RATINGS.map((value) => (
            <label
              key={value}
              className="relative cursor-pointer rounded focus-within:ring-2 focus-within:ring-teal-600"
            >
              <input
                type="radio"
                name={`rating-${productId}`}
                value={value}
                checked={rating === value}
                onChange={() => setRating(value)}
                className="sr-only"
              />
              <span className="sr-only">{value} out of 5 stars</span>
              <span
                aria-hidden="true"
                className={`text-3xl leading-none ${
                  value <= rating ? "text-amber-500" : "text-slate-300"
                }`}
              >
                ★
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <div>
        <label htmlFor={`title-${productId}`} className="field-label">
          Heading <span className="font-normal">(optional)</span>
        </label>
        <input
          id={`title-${productId}`}
          type="text"
          maxLength={160}
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="field"
        />
      </div>
      <div>
        <label htmlFor={`comment-${productId}`} className="field-label">
          Your review <span className="font-normal">(optional)</span>
        </label>
        <textarea
          id={`comment-${productId}`}
          rows={3}
          maxLength={2000}
          placeholder="What did you like or dislike?"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          className="field"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? "Saving..." : "Save Review"}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancel
        </button>
      </div>
    </form>
  );
}
