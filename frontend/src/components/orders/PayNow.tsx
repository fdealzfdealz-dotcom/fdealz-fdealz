"use client";

import { useState } from "react";
import type { OrderDetail } from "@/types/order";
import { formatINR } from "@/utils";
import { payForOrder } from "@/utils/razorpay";

/** Asks for the outstanding online payment of an order. */
export function PayNow({
  order,
  initialError = null,
  onUpdate,
}: {
  order: OrderDetail;
  initialError?: string | null;
  onUpdate: (order: OrderDetail, error: string | null) => void;
}) {
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(initialError);

  async function handlePay() {
    setError(null);
    setPaying(true);
    const result = await payForOrder(order);
    setPaying(false);
    setError(result.error);
    onUpdate(result.order, result.error);
  }

  return (
    <section className="rounded-2xl border border-amber-300 bg-amber-50 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="text-base font-bold text-amber-950">
            Payment pending
          </h2>
          <p role="status" className="mt-1 text-sm text-amber-900">
            {error ?? "Complete the payment to confirm your order."}
          </p>
        </div>
        <button
          type="button"
          disabled={paying}
          onClick={handlePay}
          className="btn-primary"
        >
          {paying ? "Please wait..." : `Pay ${formatINR(order.grandTotal)}`}
        </button>
      </div>
    </section>
  );
}
