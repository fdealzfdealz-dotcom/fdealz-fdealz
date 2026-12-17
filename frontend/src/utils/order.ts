import type { OrderDetail, OrderPayment } from "@/types/order";

interface OrderState {
  status: string;
  paymentStatus: string;
  payments?: OrderPayment[];
}

export const ORDER_STEPS = [
  { label: "Order placed", statuses: ["PENDING"] },
  { label: "Confirmed", statuses: ["CONFIRMED"] },
  { label: "Packed", statuses: ["PROCESSING", "PACKED"] },
  { label: "Shipped", statuses: ["SHIPPED"] },
  { label: "Out for delivery", statuses: ["OUT_FOR_DELIVERY"] },
  { label: "Delivered", statuses: ["DELIVERED"] },
];

export function isCashOnDelivery(order: OrderState): boolean {
  return Boolean(order.payments?.some((p) => p.provider === "COD"));
}

/** An online order the customer still has to pay for. */
export function needsPayment(order: OrderState): boolean {
  return (
    order.status === "PENDING" &&
    ["PENDING", "FAILED"].includes(order.paymentStatus) &&
    !isCashOnDelivery(order)
  );
}

/** True for an unpaid online order: it has no ORD number until it is paid. */
export function hasTemporaryNumber(order: { orderNumber: string }): boolean {
  return order.orderNumber.startsWith("PAY-");
}

/** "ORD-004", or a plain label while the order is not paid yet. */
export function orderNumberLabel(order: { orderNumber: string }): string {
  return hasTemporaryNumber(order) ? "Awaiting payment" : order.orderNumber;
}

export type StatusTone = "good" | "waiting" | "bad" | "neutral";

export function orderStatus(order: OrderState): {
  label: string;
  tone: StatusTone;
} {
  if (needsPayment(order)) return { label: "Payment pending", tone: "waiting" };
  switch (order.status) {
    case "PENDING":
      return { label: "Order placed", tone: "neutral" };
    case "CANCELLED":
      return { label: "Cancelled", tone: "bad" };
    case "REFUNDED":
      return { label: "Refunded", tone: "neutral" };
    case "DELIVERED":
      return { label: "Delivered", tone: "good" };
    case "PROCESSING":
      return { label: "Being packed", tone: "neutral" };
    default:
      return {
        label:
          ORDER_STEPS.find((s) => s.statuses.includes(order.status))?.label ??
          order.status,
        tone: "neutral",
      };
  }
}

export function paymentSummary(order: OrderState): string {
  switch (order.paymentStatus) {
    case "CAPTURED":
      return isCashOnDelivery(order) ? "Paid in cash on delivery" : "Paid online";
    case "REFUNDED":
      return "Refunded";
    case "PARTIALLY_REFUNDED":
      return "Partly refunded";
    default:
      if (isCashOnDelivery(order)) return "Cash on Delivery";
      return order.paymentStatus === "FAILED"
        ? "Online payment failed"
        : "Online payment not completed";
  }
}

/** Where a return request stands, in the customer's words. */
export function returnStatus(ret: {
  status: string;
  inspectionPassed: boolean | null;
}): string {
  switch (ret.status) {
    case "REQUESTED":
      return "Waiting for approval";
    case "APPROVED":
      return "Approved";
    case "ITEM_RECEIVED":
      return ret.inspectionPassed
        ? "Item received, refund on its way"
        : "Item received, return not accepted";
    case "REFUNDED":
      return "Refunded";
    case "CANCELLED":
      return "Cancelled";
    default:
      return "Not accepted";
  }
}

const LAST_ORDER_KEY = "fdz_last_order";

interface LastOrder {
  order: OrderDetail;
  /** Why its payment is still open, for the customer. */
  paymentError: string | null;
}

/** Keeps the placed order for this tab, so a refresh or a guest can still see it. */
export function saveLastOrder(
  order: OrderDetail,
  paymentError: string | null = null
): void {
  try {
    const value: LastOrder = { order, paymentError };
    sessionStorage.setItem(LAST_ORDER_KEY, JSON.stringify(value));
  } catch {
    // Storage blocked: signed-in customers still find the order in My Account
  }
}

export function readLastOrder(): LastOrder | null {
  try {
    const raw = sessionStorage.getItem(LAST_ORDER_KEY);
    return raw ? (JSON.parse(raw) as LastOrder) : null;
  } catch {
    return null;
  }
}
