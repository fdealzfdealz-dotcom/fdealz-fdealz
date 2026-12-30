import { OrderStatus } from "@prisma/client";
import { AppError } from "../../utils/AppError";

const ALLOWED_ORDER_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  [OrderStatus.PENDING]: [OrderStatus.CONFIRMED, OrderStatus.CANCELLED],
  [OrderStatus.CONFIRMED]: [OrderStatus.PROCESSING, OrderStatus.CANCELLED],
  [OrderStatus.PROCESSING]: [OrderStatus.PACKED, OrderStatus.CANCELLED],
  [OrderStatus.PACKED]: [OrderStatus.SHIPPED, OrderStatus.CANCELLED],
  [OrderStatus.SHIPPED]: [OrderStatus.OUT_FOR_DELIVERY, OrderStatus.DELIVERED],
  [OrderStatus.OUT_FOR_DELIVERY]: [OrderStatus.DELIVERED],
  [OrderStatus.DELIVERED]: [
    OrderStatus.RETURN_REQUESTED,
    OrderStatus.RETURNED,
    OrderStatus.REFUND_INITIATED,
    OrderStatus.REFUNDED,
  ],
  [OrderStatus.CANCELLED]: [
    OrderStatus.REFUND_INITIATED,
    OrderStatus.REFUNDED,
  ],
  [OrderStatus.RETURN_REQUESTED]: [
    OrderStatus.RETURNED,
    OrderStatus.DELIVERED,
    OrderStatus.REFUND_INITIATED,
    OrderStatus.REFUNDED,
  ],
  [OrderStatus.RETURNED]: [
    OrderStatus.REFUND_INITIATED,
    OrderStatus.REFUNDED,
  ],
  [OrderStatus.REFUND_INITIATED]: [OrderStatus.REFUNDED],
  [OrderStatus.REFUNDED]: [],
};

export function canTransitionOrderStatus(
  from: OrderStatus,
  to: OrderStatus
): boolean {
  return ALLOWED_ORDER_TRANSITIONS[from].includes(to);
}

export function assertValidOrderTransition(
  from: OrderStatus,
  to: OrderStatus
): void {
  if (!canTransitionOrderStatus(from, to)) {
    throw new AppError(
      `Invalid order state transition from ${from} to ${to}.`,
      400,
      [
        {
          field: "status",
          message: `Cannot transition order from ${from} to ${to}`,
          code: "INVALID_ORDER_TRANSITION",
        },
      ]
    );
  }
}
