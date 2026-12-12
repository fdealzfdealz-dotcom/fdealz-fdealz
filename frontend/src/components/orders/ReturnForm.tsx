"use client";

import { useState, type FormEvent } from "react";
import { ApiClientError, customerService } from "@/services";
import type { OrderItem } from "@/types/order";

const REASONS = [
  "Item arrived damaged",
  "Item does not work",
  "Wrong item received",
  "Item differs from the description",
  "No longer needed",
];

/** Asks the store to take back some or all units of an order. */
export function ReturnForm({
  orderId,
  items,
  onSaved,
  onCancel,
}: {
  orderId: string;
  /** Items with the number of units that can still be returned. */
  items: Array<{ item: OrderItem; left: number }>;
  onSaved: () => void;
  onCancel: () => void;
}) {
  const [quantities, setQuantities] = useState<Record<string, number>>(
    // With a single item there is nothing to choose
    items.length === 1 ? { [items[0].item.id]: items[0].left } : {}
  );
  const [reason, setReason] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const chosen = Object.entries(quantities)
      .filter(([, quantity]) => quantity > 0)
      .map(([orderItemId, quantity]) => ({ orderItemId, quantity }));
    if (chosen.length === 0) {
      setError("Choose at least one item to return.");
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await customerService.createReturn({
        orderId,
        reason,
        ...(notes.trim() && { customerNotes: notes.trim() }),
        items: chosen,
      });
      onSaved();
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Your request could not be sent. Please try again."
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-4 space-y-4">
      {error && (
        <p role="alert" className="alert-error">
          {error}
        </p>
      )}
      <fieldset>
        <legend className="field-label">How many do you want to return?</legend>
        <ul className="space-y-2">
          {items.map(({ item, left }) => (
            <li key={item.id}>
              <label className="flex items-center justify-between gap-4">
                <span className="line-clamp-2 text-slate-800">
                  {item.productName}
                </span>
                <select
                  value={quantities[item.id] ?? 0}
                  onChange={(e) =>
                    setQuantities({
                      ...quantities,
                      [item.id]: Number(e.target.value),
                    })
                  }
                  className="field max-w-[5rem] flex-shrink-0"
                >
                  {Array.from({ length: left + 1 }, (_, n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      <div>
        <label htmlFor="return-reason" className="field-label">
          Reason
        </label>
        <select
          id="return-reason"
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="field"
        >
          <option value="">Select reason</option>
          {REASONS.map((text) => (
            <option key={text}>{text}</option>
          ))}
        </select>
      </div>
      <div>
        <label htmlFor="return-notes" className="field-label">
          Details <span className="font-normal">(optional)</span>
        </label>
        <textarea
          id="return-notes"
          rows={3}
          maxLength={1000}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="field"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? "Sending..." : "Request Return"}
        </button>
        <button type="button" onClick={onCancel} className="btn-secondary">
          Cancel
        </button>
      </div>
    </form>
  );
}
