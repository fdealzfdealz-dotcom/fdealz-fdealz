import type { OrderDetail } from "@/types/order";
import { formatDate } from "@/utils/format";
import { ORDER_STEPS } from "@/utils/order";

/** The stages from order to delivery, with the date each one was reached. */
export function OrderTimeline({ order }: { order: OrderDetail }) {
  const reached = ORDER_STEPS.findIndex((s) => s.statuses.includes(order.status));
  if (reached === -1) return null; // Cancelled or refunded

  const dateOf = (statuses: string[]) =>
    order.statusHistory?.find((h) => statuses.includes(h.toStatus))?.createdAt;

  return (
    <ol aria-label="Order progress" className="flex flex-col sm:flex-row">
      {ORDER_STEPS.map((step, idx) => {
        const done = idx <= reached;
        const date = idx === 0 ? order.placedAt : done && dateOf(step.statuses);
        return (
          <li
            key={step.label}
            aria-current={idx === reached ? "step" : undefined}
            className="relative flex gap-3 pb-5 last:pb-0 sm:flex-1 sm:flex-col sm:items-center sm:gap-2 sm:pb-0 sm:text-center"
          >
            {idx > 0 && (
              <span
                aria-hidden="true"
                className={`absolute -top-5 left-3 h-5 w-0.5 -translate-x-1/2 sm:left-auto sm:right-[calc(50%+0.75rem)] sm:top-3 sm:h-0.5 sm:w-[calc(100%-1.5rem)] sm:translate-x-0 ${
                  done ? "bg-teal-700" : "bg-slate-200"
                }`}
              />
            )}
            <span
              aria-hidden="true"
              className={`relative flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full border-2 text-[11px] font-bold ${
                done
                  ? "border-teal-700 bg-teal-700 text-white"
                  : "border-slate-300 bg-white"
              }`}
            >
              {done && "✓"}
            </span>
            <span>
              <span
                className={`block text-xs ${
                  idx === reached
                    ? "font-bold text-slate-900"
                    : done
                      ? "font-medium text-slate-800"
                      : "text-slate-500"
                }`}
              >
                {step.label}
              </span>
              {date && (
                <span className="block text-[11px] text-slate-500">
                  {formatDate(date)}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
