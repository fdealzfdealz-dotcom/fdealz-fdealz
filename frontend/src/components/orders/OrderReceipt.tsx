import Link from "next/link";
import { PriceBreakdown } from "@/components/ui/PriceBreakdown";
import type { OrderDetail } from "@/types/order";
import { formatINR } from "@/utils";
import { addressLine } from "@/utils/address";
import { paymentSummary } from "@/utils/order";

/** What was ordered, where it goes and what it costs. */
export function OrderReceipt({
  order,
  showSku = false,
}: {
  order: OrderDetail;
  showSku?: boolean;
}) {
  const address = order.shippingAddressSnapshot;
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px] lg:items-start">
      <section className="card">
        <h2 className="border-b border-slate-100 px-5 py-4 text-base font-bold text-slate-900">
          Items ({order.items.reduce((sum, item) => sum + item.quantity, 0)})
        </h2>
        <ul className="divide-y divide-slate-100">
          {order.items.map((item) => (
            <li key={item.id} className="flex gap-4 p-5">
              <ItemImage url={item.imageUrl} />
              <div className="min-w-0 flex-1">
                <Link
                  href={`/products/${item.productSlug}`}
                  className="line-clamp-2 text-sm font-semibold text-slate-900 hover:text-teal-700"
                >
                  {item.productName}
                </Link>
                {item.variantName && (
                  <p className="mt-0.5 text-xs text-slate-500">
                    {item.variantName}
                  </p>
                )}
                {item.variant?.attributes && item.variant.attributes.length > 0 && (
                  <div className="mt-1 flex flex-wrap gap-1">
                    {item.variant.attributes.map((attr, idx) => (
                      <span
                        key={`${attr.attribute.name}-${idx}`}
                        className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700"
                      >
                        {attr.attribute.name}: {attr.value}
                      </span>
                    ))}
                  </div>
                )}
                {showSku && (
                  <p className="mt-0.5 font-mono text-xs font-semibold text-slate-700">
                    {item.sku}
                  </p>
                )}
                <p className="mt-1 text-xs text-slate-600">
                  {formatINR(item.unitPrice)} × {item.quantity}
                </p>
              </div>
              <p className="flex-shrink-0 text-sm font-bold tabular-nums text-slate-900">
                {formatINR(Number(item.unitPrice) * item.quantity)}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <div className="space-y-6">
        <section className="card p-5 text-sm">
          <h2 className="text-base font-bold text-slate-900">Delivery to</h2>
          <p className="mt-3 font-semibold text-slate-900">{address.fullName}</p>
          <p className="mt-1 break-words leading-relaxed text-slate-600">
            {addressLine(address)}
          </p>
          <p className="mt-1 break-words text-slate-600">
            {[address.mobile, address.email].filter(Boolean).join(" · ")}
          </p>
        </section>
        <section className="card p-5 text-sm">
          <h2 className="text-base font-bold text-slate-900">Payment</h2>
          <p className="mb-4 mt-1 text-slate-600">
            {paymentSummary(order)}
            {order.couponCode && ` · Coupon ${order.couponCode}`}
          </p>
          <PriceBreakdown
            subtotal={order.subtotal}
            discount={order.discountTotal}
            tax={order.taxTotal}
            shipping={order.shippingTotal}
            total={order.grandTotal}
            couponCode={order.couponCode}
          />
        </section>
      </div>
    </div>
  );
}

export function ItemImage({
  url,
  className = "h-16 w-16",
}: {
  url: string | null | undefined;
  className?: string;
}) {
  return (
    <span
      className={`flex flex-shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50 p-1 ${className}`}
    >
      {url && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt=""
          className="h-full w-full object-contain mix-blend-multiply"
        />
      )}
    </span>
  );
}
