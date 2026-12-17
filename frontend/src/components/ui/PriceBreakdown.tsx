import { formatINR } from "@/utils";

interface PriceBreakdownProps {
  subtotal: string;
  discount: string;
  tax: string;
  shipping: string;
  total: string;
  couponCode?: string | null;
  shippingLabel?: string;
}

export function PriceBreakdown({
  subtotal,
  discount,
  tax,
  shipping,
  total,
  couponCode,
  shippingLabel = "Delivery Charges",
}: PriceBreakdownProps) {
  const discountLabel = couponCode ? `Discount (${couponCode})` : "Discount";
  const rows: Array<[string, string, string?]> = [
    ["Amount (Subtotal)", formatINR(subtotal)],
    ...(Number(discount) > 0
      ? [
          [discountLabel, `−${formatINR(discount)}`, "text-emerald-700"] as [
            string,
            string,
            string,
          ],
        ]
      : []),
    ["GST", formatINR(tax)],
    [shippingLabel, Number(shipping) === 0 ? "Free" : formatINR(shipping)],
  ];

  return (
    <dl className="space-y-2.5 border-t border-slate-200 pt-4">
      {rows.map(([label, value, className]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-slate-600">{label}</dt>
          <dd
            className={`font-medium tabular-nums ${className ?? "text-slate-900"}`}
          >
            {value}
          </dd>
        </div>
      ))}
      <div className="flex justify-between gap-4 border-t border-slate-200 pt-3 text-lg font-extrabold text-slate-900">
        <dt>Total</dt>
        <dd className="tabular-nums">{formatINR(total)}</dd>
      </div>
    </dl>
  );
}
