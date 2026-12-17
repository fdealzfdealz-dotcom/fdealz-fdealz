import Link from "next/link";
import type { CustomerOrder } from "@/services/customerService";
import { formatINR } from "@/utils";
import { formatDate } from "@/utils/format";
import { needsPayment, orderNumberLabel, paymentSummary } from "@/utils/order";
import { ItemImage } from "./OrderReceipt";
import { OrderStatusBadge } from "./OrderStatusBadge";

const MAX_IMAGES = 4;

/** The customer's orders, newest first, each opening its tracking page. */
export function MyOrders({ orders }: { orders: CustomerOrder[] }) {
  if (orders.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 px-6 py-12 text-center">
        <p className="text-sm font-semibold text-slate-900">No orders yet</p>
        <p className="mt-1 text-sm text-slate-600">
          Your orders and their delivery status will appear here.
        </p>
        <Link href="/products" className="btn-primary mt-5">
          Start Shopping
        </Link>
      </div>
    );
  }

  return (
    <ul className="space-y-4">
      {orders.map((order) => {
        const [first, ...others] = order.items;
        const hidden = order.items.length - MAX_IMAGES;
        return (
          <li
            key={order.id}
            className="rounded-2xl border border-slate-200 p-4 sm:p-5"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="break-all font-mono text-sm font-bold text-slate-900">
                  {orderNumberLabel(order)}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">
                  {formatDate(order.placedAt)} · {paymentSummary(order)}
                </p>
              </div>
              <OrderStatusBadge order={order} />
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-1.5">
                {order.items.slice(0, MAX_IMAGES).map((item) => (
                  <ItemImage
                    key={item.id}
                    url={item.imageUrl}
                    className="h-12 w-12"
                  />
                ))}
                {hidden > 0 && (
                  <span className="text-xs text-slate-500">+{hidden}</span>
                )}
              </div>
              <p className="line-clamp-2 min-w-0 flex-1 basis-40 text-xs text-slate-700">
                {first?.productName}
                {others.length > 0 &&
                  ` and ${others.length} more ${others.length === 1 ? "item" : "items"}`}
              </p>
            </div>

            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <p className="text-base font-extrabold tabular-nums text-slate-900">
                {formatINR(order.grandTotal)}
              </p>
              <Link
                href={`/orders/${order.id}`}
                className={needsPayment(order) ? "btn-primary" : "btn-secondary"}
              >
                {needsPayment(order) ? "Pay Now" : "View & Track"}
              </Link>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
