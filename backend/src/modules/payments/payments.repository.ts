import type { PaymentStatus, Prisma, RefundStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { isTemporaryOrderReference, nextSequenceNumber } from "../../utils/sequence";
import { inventoryRepository } from "../inventory/inventory.repository";

type DbClient = Prisma.TransactionClient | typeof prisma;

export const paymentRepository = {
  findOrderWithPayments(orderId: string, db: DbClient = prisma) {
    return db.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            variant: { include: { inventory: true } },
          },
        },
        payments: { orderBy: { createdAt: "desc" } },
      },
    });
  },

  findPaymentById(paymentId: string, db: DbClient = prisma) {
    return db.payment.findUnique({
      where: { id: paymentId },
      include: {
        order: true,
        refunds: true,
      },
    });
  },

  findPaymentByProviderId(providerPaymentId: string, db: DbClient = prisma) {
    return db.payment.findFirst({
      where: { providerPaymentId },
      include: { order: true },
    });
  },

  updatePayment(
    paymentId: string,
    data: Prisma.PaymentUpdateInput,
    db: DbClient = prisma
  ) {
    return db.payment.update({ where: { id: paymentId }, data });
  },

  createPayment(data: Prisma.PaymentCreateInput, db: DbClient = prisma) {
    return db.payment.create({ data });
  },

  /**
   * Marks the order paid and, for an online order, gives it its real ORD
   * number. Call inside a transaction so the number is taken only if the
   * payment is saved.
   */
  async updateOrderPaymentCaptured(
    orderId: string,
    comment: string,
    db: Prisma.TransactionClient
  ) {
    const current = await db.order.findUniqueOrThrow({
      where: { id: orderId },
      select: { orderNumber: true },
    });
    const orderNumber = isTemporaryOrderReference(current.orderNumber)
      ? await nextSequenceNumber("order", db)
      : undefined;
    return db.order.update({
      where: { id: orderId },
      data: {
        ...(orderNumber ? { orderNumber, placedAt: new Date() } : {}),
        status: "CONFIRMED",
        paymentStatus: "CAPTURED",
        statusHistory: {
          create: {
            fromStatus: "PENDING",
            toStatus: "CONFIRMED",
            comment,
          },
        },
      },
    });
  },

  updateOrderPaymentStatus(
    orderId: string,
    paymentStatus: PaymentStatus,
    db: DbClient = prisma
  ) {
    return db.order.update({
      where: { id: orderId },
      data: { paymentStatus },
    });
  },

  commitReservedInventoryToSale(
    inventoryId: string,
    quantity: number,
    orderNumber: string,
    db: DbClient = prisma
  ) {
    return inventoryRepository.finalizeReservedStock(
      inventoryId,
      quantity,
      orderNumber,
      db
    );
  },

  findWebhookEventByEventId(eventId: string, db: DbClient = prisma) {
    return db.paymentWebhookEvent.findUnique({ where: { eventId } });
  },

  createWebhookEvent(
    data: Prisma.PaymentWebhookEventCreateInput,
    db: DbClient = prisma
  ) {
    return db.paymentWebhookEvent.create({ data });
  },

  markWebhookEventProcessed(
    id: string,
    errorMessage?: string,
    db: DbClient = prisma
  ) {
    return db.paymentWebhookEvent.update({
      where: { id },
      data: {
        processed: true,
        processedAt: new Date(),
        ...(errorMessage && { errorMessage }),
      },
    });
  },

  createRefund(data: Prisma.RefundCreateInput, db: DbClient = prisma) {
    return db.refund.create({ data });
  },

  findRefundByProviderId(providerRefundId: string, db: DbClient = prisma) {
    return db.refund.findFirst({ where: { providerRefundId } });
  },

  updateRefundStatus(
    refundId: string,
    status: RefundStatus,
    db: DbClient = prisma
  ) {
    return db.refund.update({
      where: { id: refundId },
      data: {
        status,
        ...(status === "SUCCEEDED" ? { processedAt: new Date() } : {}),
      },
    });
  },
};
