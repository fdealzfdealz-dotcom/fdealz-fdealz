import { OrderStatus, RefundStatus, ReturnStatus, type Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { nextSequenceNumber } from "../../utils/sequence";
import { withTransaction } from "../../utils/transaction";
import { inventoryRepository } from "../inventory/inventory.repository";
import { notificationService, extractOrderContact } from "../notifications/notification.service";
import { paymentService } from "../payments/payments.service";
import { returnsRepository } from "./returns.repository";

async function getExchangeMap(): Promise<
  Record<string, { productId: string; productName: string; variantName?: string; sku?: string; notes?: string }>
> {
  const row = await prisma.storeSetting.findUnique({
    where: { key: "return_exchanges" },
  });
  if (!row) return {};
  const val = row.value as unknown;
  if (typeof val === "string") {
    try {
      return JSON.parse(val);
    } catch {
      return {};
    }
  }
  return (val && typeof val === "object" ? val : {}) as Record<
    string,
    { productId: string; productName: string; variantName?: string; sku?: string; notes?: string }
  >;
}

const DEFAULT_RETURN_WINDOW_DAYS = 7;

export const returnsService = {
  async getReturnWindowDays(): Promise<number> {
    const setting = await returnsRepository.findReturnWindowSetting();
    const val = setting?.value as { days?: number } | null;
    return typeof val?.days === "number" ? val.days : DEFAULT_RETURN_WINDOW_DAYS;
  },

  updateReturnWindowDays(days: number, adminUserId?: string) {
    return returnsRepository.upsertReturnWindowSetting(days, adminUserId);
  },

  async listAdmin(query: {
    page?: number;
    limit?: number;
    status?: ReturnStatus;
  }) {
    const { page, limit, skip } = parsePagination(query);
    const where: Prisma.ReturnRequestWhereInput = query.status
      ? { status: query.status }
      : {};
    const [[items, total], exchangeMap] = await Promise.all([
      returnsRepository.findMany(where, skip, limit),
      getExchangeMap(),
    ]);
    return {
      items: items.map((r) => ({
        ...r,
        exchange: exchangeMap[r.id] ?? null,
      })),
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async requestReturn(
    userId: string,
    dto: {
      orderId: string;
      reason: string;
      customerNotes?: string;
      images?: string[];
      items: Array<{ orderItemId: string; quantity: number; reason?: string }>;
    }
  ) {
    const order = await returnsRepository.findOrderForReturn(dto.orderId);
    if (!order) {
      throw new AppError("Order not found.", 404);
    }
    if (order.userId !== userId) {
      throw new AppError(
        "Forbidden: cannot request a return for another user's order.",
        403
      );
    }
    if (order.status !== OrderStatus.DELIVERED) {
      throw new AppError(
        "Returns can only be requested for delivered orders.",
        400,
        [{ message: "Order not delivered", code: "ORDER_NOT_DELIVERED" }]
      );
    }

    const globalWindowDays = await this.getReturnWindowDays();
    const referenceDate =
      order.shipments[0]?.deliveredAt ??
      order.statusHistory?.[0]?.createdAt ??
      order.placedAt;
    const daysSinceDelivery =
      (Date.now() - referenceDate.getTime()) / (24 * 60 * 60 * 1000);

    // Units already in an open or finished return can't be returned again
    const returned = new Map<string, number>();
    for (const item of (order.returnRequests ?? []).flatMap((r) => r.items)) {
      returned.set(
        item.orderItemId,
        (returned.get(item.orderItemId) ?? 0) + item.quantity
      );
    }

    for (const reqItem of dto.items) {
      const orderItem = order.items.find((i) => i.id === reqItem.orderItemId);
      if (!orderItem) {
        throw new AppError(
          `Order item "${reqItem.orderItemId}" does not belong to this order.`,
          400
        );
      }
      if (reqItem.quantity > orderItem.quantity) {
        throw new AppError(
          `Requested return quantity exceeds purchased quantity for "${orderItem.productName}".`,
          400
        );
      }
      const totalReturned =
        (returned.get(orderItem.id) ?? 0) + reqItem.quantity;
      returned.set(orderItem.id, totalReturned);
      if (totalReturned > orderItem.quantity) {
        throw new AppError(
          `A return was already requested for "${orderItem.productName}".`,
          409,
          [{ message: "Already requested", code: "RETURN_ALREADY_REQUESTED" }]
        );
      }
      if (orderItem.product && !orderItem.product.isReturnable) {
        throw new AppError(
          `Product "${orderItem.productName}" is not eligible for return.`,
          400,
          [{ message: "Product not returnable", code: "NOT_RETURNABLE" }]
        );
      }

      const effectiveWindow =
        orderItem.product?.returnWindowDays ?? globalWindowDays;
      if (daysSinceDelivery > effectiveWindow) {
        throw new AppError(
          `Return window of ${effectiveWindow} days has expired for "${orderItem.productName}".`,
          400,
          [{ message: "Return window expired", code: "RETURN_WINDOW_EXPIRED" }]
        );
      }
    }

    return withTransaction(async (tx) =>
      returnsRepository.createReturn(
        {
          returnNumber: await nextSequenceNumber("return", tx),
          order: { connect: { id: order.id } },
          user: { connect: { id: userId } },
          status: ReturnStatus.REQUESTED,
          reason: dto.reason,
          customerNotes: dto.customerNotes,
          ...(dto.images && { images: dto.images as Prisma.InputJsonValue }),
          items: {
            create: dto.items.map((item) => ({
              orderItemId: item.orderItemId,
              quantity: item.quantity,
              reason: item.reason,
            })),
          },
        },
        tx
      )
    );
  },

  async cancelByCustomer(id: string, userId: string) {
    const ret = await returnsRepository.findById(id);
    if (!ret || ret.userId !== userId) {
      throw new AppError("Return request not found.", 404);
    }
    if (ret.status !== ReturnStatus.REQUESTED) {
      throw new AppError(
        "This return is already being processed and can't be cancelled.",
        400
      );
    }
    return returnsRepository.updateReturn(id, {
      status: ReturnStatus.CANCELLED,
      resolvedAt: new Date(),
    });
  },

  async approve(id: string, adminNotes?: string) {
    const ret = await returnsRepository.findById(id);
    if (!ret) throw new AppError("Return request not found.", 404);
    if (ret.status !== ReturnStatus.REQUESTED) {
      throw new AppError("Only REQUESTED returns can be approved.", 400);
    }
    const updated = await returnsRepository.updateReturn(id, {
      status: ReturnStatus.APPROVED,
      adminNotes,
    });
    const contact = ret.order ? extractOrderContact(ret.order) : { email: null, customerName: "Customer" };
    notificationService
      .sendReturnStatus({
        userId: ret.userId,
        email: contact.email,
        customerName: contact.customerName,
        orderNumber: ret.order?.orderNumber ?? ret.orderId,
        status: ReturnStatus.APPROVED,
        notes: adminNotes,
      })
      .catch(() => {});
    return updated;
  },

  async reject(id: string, adminNotes?: string) {
    const ret = await returnsRepository.findById(id);
    if (!ret) throw new AppError("Return request not found.", 404);
    if (ret.status !== ReturnStatus.REQUESTED) {
      throw new AppError("Only REQUESTED returns can be rejected.", 400);
    }
    const updated = await returnsRepository.updateReturn(id, {
      status: ReturnStatus.REJECTED,
      adminNotes,
      resolvedAt: new Date(),
    });
    const contact = ret.order ? extractOrderContact(ret.order) : { email: null, customerName: "Customer" };
    notificationService
      .sendReturnStatus({
        userId: ret.userId,
        email: contact.email,
        customerName: contact.customerName,
        orderNumber: ret.order?.orderNumber ?? ret.orderId,
        status: ReturnStatus.REJECTED,
        notes: adminNotes,
      })
      .catch(() => {});
    return updated;
  },

  async schedulePickup(
    id: string,
    dto: { pickupCarrier: string; pickupTrackingNumber: string }
  ) {
    const ret = await returnsRepository.findById(id);
    if (!ret) throw new AppError("Return request not found.", 404);
    if (ret.status !== ReturnStatus.APPROVED) {
      throw new AppError("Return must be APPROVED before scheduling pickup.", 400);
    }
    return returnsRepository.updateReturn(id, {
      pickupCarrier: dto.pickupCarrier,
      pickupTrackingNumber: dto.pickupTrackingNumber,
    });
  },

  async recordInspection(
    id: string,
    dto: { inspectionPassed: boolean; inspectionNotes?: string },
    adminUserId?: string
  ) {
    const ret = await returnsRepository.findById(id);
    if (!ret) throw new AppError("Return request not found.", 404);
    if (ret.status !== ReturnStatus.APPROVED) {
      throw new AppError("Return must be APPROVED before inspection.", 400);
    }
    const updated = await withTransaction(async (tx) => {
      const saved = await returnsRepository.updateReturn(
        id,
        {
          status: ReturnStatus.ITEM_RECEIVED,
          inspectionPassed: dto.inspectionPassed,
          inspectionNotes: dto.inspectionNotes,
        },
        tx
      );

      if (dto.inspectionPassed) {
        for (const retItem of ret.items) {
          const variantId = retItem.orderItem.variantId;
          if (!variantId) continue;
          const inv = await inventoryRepository.findByVariantId(variantId, tx);
          if (inv) {
            await inventoryRepository.restoreSoldStock(
              inv.id,
              retItem.quantity,
              ret.returnNumber,
              adminUserId,
              tx
            );
          }
        }
      }

      return saved;
    });
    const contact = ret.order ? extractOrderContact(ret.order) : { email: null, customerName: "Customer" };
    notificationService
      .sendReturnStatus({
        userId: ret.userId,
        email: contact.email,
        customerName: contact.customerName,
        orderNumber: ret.order?.orderNumber ?? ret.orderId,
        status: ReturnStatus.ITEM_RECEIVED,
        notes: dto.inspectionNotes,
      })
      .catch(() => {});
    return updated;
  },

  async selectExchangeProduct(
    id: string,
    dto: { productId: string; variantId?: string; notes?: string }
  ) {
    const ret = await returnsRepository.findById(id);
    if (!ret) throw new AppError("Return request not found.", 404);

    const product = await prisma.product.findUnique({
      where: { id: dto.productId },
      include: { variants: true },
    });
    if (!product) throw new AppError("Exchange product not found.", 404);

    const variant = dto.variantId
      ? product.variants.find((v) => v.id === dto.variantId)
      : product.variants[0];

    const map = await getExchangeMap();
    map[id] = {
      productId: product.id,
      productName: product.name,
      variantName: variant?.name,
      sku: variant?.sku ?? product.sku,
      notes: dto.notes,
    };

    await prisma.storeSetting.upsert({
      where: { key: "return_exchanges" },
      create: {
        key: "return_exchanges",
        value: JSON.stringify(map),
        group: "after_sales",
      },
      update: { value: JSON.stringify(map) },
    });

    await returnsRepository.updateReturn(id, {
      adminNotes: `Exchange selected: ${product.name}${variant ? ` (${variant.name})` : ""}${dto.notes ? ` — ${dto.notes}` : ""}`,
    });

    const contact = ret.order ? extractOrderContact(ret.order) : { email: null, customerName: "Customer" };
    notificationService
      .sendReturnStatus({
        userId: ret.userId,
        email: contact.email,
        customerName: contact.customerName,
        orderNumber: ret.order?.orderNumber ?? ret.orderId,
        status: "EXCHANGE_SELECTED",
        notes: `Replacement item: ${product.name}${variant ? ` (${variant.name})` : ""}`,
      })
      .catch(() => {});

    return map[id];
  },

  async initiateRefundForReturn(
    id: string,
    dto: { amount: number; reason: string }
  ) {
    const ret = await returnsRepository.findById(id);
    if (!ret) throw new AppError("Return request not found.", 404);

    if (ret.status !== ReturnStatus.ITEM_RECEIVED || !ret.inspectionPassed) {
      throw new AppError(
        "Return is not eligible for refund until item is received and passes inspection.",
        400,
        [{ message: "Refund ineligible", code: "REFUND_INELIGIBLE" }]
      );
    }

    if (ret.refunds?.some((r) => r.status !== RefundStatus.FAILED)) {
      throw new AppError("A refund was already sent for this return.", 409);
    }

    const capturedPayment = ret.order.payments[0];
    if (!capturedPayment) {
      throw new AppError("No captured payment found for this order.", 400);
    }

    // Never fabricate refunds: delegate to real payment provider integration
    const refund = await paymentService.initiateRefund({
      paymentId: capturedPayment.id,
      amount: dto.amount,
      reason: dto.reason,
      returnRequestId: ret.id,
    });

    // Only mark return REFUNDED if provider confirmed SUCCEEDED
    if (refund.status === RefundStatus.SUCCEEDED) {
      await returnsRepository.updateReturn(ret.id, {
        status: ReturnStatus.REFUNDED,
        resolvedAt: new Date(),
      });
    }

    return refund;
  },
};
