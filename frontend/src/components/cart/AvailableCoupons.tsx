"use client";

import { useEffect, useState } from "react";
import { cartService } from "@/services";
import type { AvailableCoupon } from "@/services/cartService";
import { formatINR } from "@/utils";

function offerText(coupon: AvailableCoupon): string {
  if (coupon.discountType === "FREE_SHIPPING") return "Free shipping";
  if (coupon.discountType === "FIXED_AMOUNT") {
    return `${formatINR(coupon.discountValue)} off`;
  }
  const upTo = coupon.maxDiscountAmount
    ? `, up to ${formatINR(coupon.maxDiscountAmount)}`
    : "";
  return `${Number(coupon.discountValue)}% off${upTo}`;
}

/** Coupons the store is offering now, each applied with one click. */
export function AvailableCoupons({
  subtotal,
  appliedCode,
  disabled,
  onApply,
}: {
  subtotal: number;
  appliedCode: string | null;
  disabled: boolean;
  onApply: (code: string) => void;
}) {
  const [coupons, setCoupons] = useState<AvailableCoupon[]>([]);

  useEffect(() => {
    cartService
      .listCoupons()
      .then((res) => setCoupons(res.data ?? []))
      // The code box still works without the list
      .catch(() => {});
  }, []);

  if (coupons.length === 0) return null;

  return (
    <div>
      <h3 className="text-xs font-semibold text-slate-700">
        Available coupons
      </h3>
      <ul className="mt-2 max-h-64 space-y-2 overflow-y-auto">
        {coupons.map((coupon) => {
          const minimum = Number(coupon.minOrderAmount ?? 0);
          const shortBy = minimum - subtotal;
          const isApplied = coupon.code === appliedCode;
          return (
            <li
              key={coupon.code}
              className="flex items-center justify-between gap-3 rounded-lg border border-dashed border-teal-300 bg-teal-50/60 p-2.5"
            >
              <div className="min-w-0">
                <p className="break-all font-mono text-xs font-bold text-teal-900">
                  {coupon.code}
                </p>
                <p className="text-xs text-slate-700">
                  {offerText(coupon)}
                  {minimum > 0 && ` on orders from ${formatINR(minimum)}`}
                </p>
                {coupon.description && (
                  <p className="break-words text-[11px] text-slate-500">
                    {coupon.description}
                  </p>
                )}
                {shortBy > 0 && (
                  <p className="text-[11px] font-medium text-amber-700">
                    Add {formatINR(shortBy)} more to use this
                  </p>
                )}
              </div>
              {isApplied ? (
                <span className="flex-shrink-0 text-xs font-semibold text-emerald-700">
                  Applied
                </span>
              ) : (
                <button
                  type="button"
                  aria-label={`Apply coupon ${coupon.code}`}
                  disabled={disabled || shortBy > 0}
                  onClick={() => onApply(coupon.code)}
                  className="flex-shrink-0 rounded-full border border-teal-700 bg-white px-3 py-1 text-xs font-semibold text-teal-800 transition hover:bg-teal-700 hover:text-white disabled:cursor-not-allowed disabled:border-slate-300 disabled:bg-white disabled:text-slate-400"
                >
                  Apply
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
