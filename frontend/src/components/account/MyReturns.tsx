"use client";

import Link from "next/link";
import { useState } from "react";
import { ApiClientError, customerService } from "@/services";
import type { CustomerReturn } from "@/services/customerService";
import { formatDate } from "@/utils/format";
import { returnStatus } from "@/utils/order";

/** The customer's return requests; one can be cancelled until it is approved. */
export function MyReturns({
  returns,
  onChange,
}: {
  returns: CustomerReturn[];
  onChange: (returns: CustomerReturn[]) => void;
}) {
  const [error, setError] = useState<string | null>(null);

  async function handleCancel(ret: CustomerReturn) {
    if (!window.confirm(`Cancel return request ${ret.returnNumber}?`)) return;
    setError(null);
    try {
      await customerService.cancelReturn(ret.id);
      const { data } = await customerService.listReturns();
      onChange(data ?? []);
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "The request could not be cancelled. Please try again."
      );
    }
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-base font-bold text-slate-900">My Returns</h2>
        <p className="text-xs text-slate-500">
          To return an item, open its delivered order.
        </p>
      </div>
      {error && (
        <p role="alert" className="alert-error">
          {error}
        </p>
      )}
      {returns.length === 0 && (
        <p className="text-sm text-slate-600">No return requests yet.</p>
      )}
      {returns.map((ret) => (
        <article
          key={ret.id}
          className="rounded-2xl border border-slate-200 p-4 text-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-mono font-bold text-slate-900">
              {ret.returnNumber}
            </p>
            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
              {returnStatus(ret)}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            <Link
              href={`/orders/${ret.orderId}`}
              className="font-semibold text-teal-700 hover:text-teal-900"
            >
              {ret.order.orderNumber}
            </Link>{" "}
            · {formatDate(ret.requestedAt)}
          </p>
          <p className="mt-2 break-words text-slate-700">{ret.reason}</p>
          {ret.adminNotes && (
            <p className="mt-1 break-words text-slate-600">
              Store reply: {ret.adminNotes}
            </p>
          )}
          {ret.status === "REQUESTED" && (
            <button
              type="button"
              onClick={() => void handleCancel(ret)}
              className="mt-3 text-xs font-semibold text-red-600 hover:text-red-800"
            >
              Cancel Request
            </button>
          )}
        </article>
      ))}
    </div>
  );
}
