"use client";

import { useState, type FormEvent } from "react";
import { AvailableCoupons } from "./AvailableCoupons";

/** Coupon code entry, the applied coupon, and the coupons on offer. */
export function CouponBox({
  subtotal,
  appliedCode,
  disabled,
  onChange,
}: {
  subtotal: number;
  appliedCode: string | null;
  disabled: boolean;
  /** Receives null to remove the coupon; resolves to whether it worked. */
  onChange: (code: string | null) => Promise<boolean>;
}) {
  const [input, setInput] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const code = input.trim();
    if (code && (await onChange(code))) setInput("");
  }

  return (
    <div className="space-y-4">
      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          aria-label="Coupon code"
          placeholder="Coupon code"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          className="field min-w-0 flex-1"
        />
        <button type="submit" disabled={disabled} className="btn-secondary">
          Apply
        </button>
      </form>
      {appliedCode && (
        <p className="flex items-center justify-between gap-3 text-xs font-semibold text-emerald-700">
          <span className="break-all">Coupon {appliedCode} applied</span>
          <button
            type="button"
            aria-label="Remove coupon"
            disabled={disabled}
            onClick={() => void onChange(null)}
            className="text-red-600 hover:underline disabled:opacity-50"
          >
            Remove
          </button>
        </p>
      )}
      <AvailableCoupons
        subtotal={subtotal}
        appliedCode={appliedCode}
        disabled={disabled}
        onApply={(code) => void onChange(code)}
      />
    </div>
  );
}
