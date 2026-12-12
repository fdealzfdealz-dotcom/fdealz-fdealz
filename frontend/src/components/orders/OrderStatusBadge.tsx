import { orderStatus, type StatusTone } from "@/utils/order";

const TONES: Record<StatusTone, string> = {
  good: "bg-emerald-100 text-emerald-800",
  waiting: "bg-amber-100 text-amber-900",
  bad: "bg-red-100 text-red-700",
  neutral: "bg-teal-100 text-teal-900",
};

export function OrderStatusBadge({
  order,
}: {
  order: Parameters<typeof orderStatus>[0];
}) {
  const { label, tone } = orderStatus(order);
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${TONES[tone]}`}
    >
      {label}
    </span>
  );
}
