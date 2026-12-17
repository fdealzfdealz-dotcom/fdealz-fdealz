import {
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  RefundStatus,
  type Prisma,
} from "@prisma/client";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { withTransaction } from "../../utils/transaction";
import { notificationService, extractOrderContact } from "../notifications/notification.service";
import { assertValidOrderTransition } from "../orders/orderStateMachine";
import { paymentRepository } from "./payments.repository";
import {
  razorpayGateway,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "./razorpay.client";

export const paymentService = {
  async createRazorpayOrder(orderId: string, userId?: string) {
    const order = await paymentRepository.findOrderWithPayments(orderId);
    if (!order) {
      throw new AppError("Order not found.", 404);
    }

    if (userId && order.userId && order.userId !== userId) {
      throw new AppError("Forbidden: cannot pay for another user's order.", 403);
    }

    if (order.paymentStatus === PaymentStatus.CAPTURED) {
      throw new AppError("Order is already paid.", 400);
    }

    if (order.status === OrderStatus.CANCELLED) {
      throw new AppError("Cannot pay for a cancelled order.", 400);
    }

    const amountPaise = Math.round(Number(order.grandTotal) * 100);
    const rzpOrder = await razorpayGateway.createOrder({
      amountPaise,
      currency: order.currency,
      receipt: order.orderNumber,
    });

    await withTransaction(async (tx) => {
      const existingPayment = order.payments.find(
        (p) =>
          p.provider === PaymentProvider.RAZORPAY &&
          p.status === PaymentStatus.PENDING
      );

      if (existingPayment) {
        await paymentRepository.updatePayment(
          existingPayment.id,
          {
            rawResponse: {
              razorpayOrderId: rzpOrder.id,
              amountPaise,
              currency: order.currency,
            },
          },
          tx
        );
      } else {
        await paymentRepository.createPayment(
          {
            order: { connect: { id: order.id } },
            provider: PaymentProvider.RAZORPAY,
            status: PaymentStatus.PENDING,
            amount: order.grandTotal,
            currency: order.currency,
            rawResponse: {
              razorpayOrderId: rzpOrder.id,
              amountPaise,
              currency: order.currency,
            },
          },
          tx
        );
      }
    });

    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      razorpayOrderId: rzpOrder.id,
      amountPaise,
      currency: order.currency,
      keyId: env.razorpayKeyId,
    };
  },

  async verifyAndCapturePayment(dto: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) {
    const order = await paymentRepository.findOrderWithPayments(dto.orderId);
    if (!order) {
      throw new AppError("Order not found.", 404);
    }

    if (order.paymentStatus === PaymentStatus.CAPTURED) {
      return { alreadyCaptured: true, order };
    }

    // 1. Verify HMAC-SHA256 signature on backend
    const validSig = verifyRazorpayPaymentSignature({
      razorpayOrderId: dto.razorpayOrderId,
      razorpayPaymentId: dto.razorpayPaymentId,
      razorpaySignature: dto.razorpaySignature,
    });

    if (!validSig) {
      throw new AppError("Invalid Razorpay payment signature.", 400, [
        { message: "Payment signature verification failed", code: "INVALID_SIGNATURE" },
      ]);
    }

    // 2. Verify Razorpay order reference, amount, and currency against stored payment
    const matchingPayment = order.payments.find((p) => {
      const raw = p.rawResponse as { razorpayOrderId?: string } | null;
      return raw?.razorpayOrderId === dto.razorpayOrderId;
    });

    if (!matchingPayment) {
      throw new AppError(
        "Razorpay order reference does not match this order.",
        400,
        [{ message: "Order reference mismatch", code: "ORDER_REF_MISMATCH" }]
      );
    }

    if (
      Number(matchingPayment.amount) !== Number(order.grandTotal) ||
      matchingPayment.currency !== order.currency
    ) {
      throw new AppError("Payment amount or currency mismatch.", 400, [
        { message: "Amount or currency mismatch", code: "AMOUNT_MISMATCH" },
      ]);
    }

    assertValidOrderTransition(order.status, OrderStatus.CONFIRMED);

    const updatedOrder = await withTransaction(async (tx) => {
      await paymentRepository.updatePayment(
        matchingPayment.id,
        {
          status: PaymentStatus.CAPTURED,
          providerPaymentId: dto.razorpayPaymentId,
          paidAt: new Date(),
          rawResponse: {
            razorpayOrderId: dto.razorpayOrderId,
            razorpayPaymentId: dto.razorpayPaymentId,
            verifiedAt: new Date().toISOString(),
          },
        },
        tx
      );

      // Paid: the order gets its real ORD number here
      const confirmed = await paymentRepository.updateOrderPaymentCaptured(
        order.id,
        `Razorpay payment ${dto.razorpayPaymentId} verified and captured`,
        tx
      );

      for (const item of order.items) {
        if (item.variant?.inventory) {
          await paymentRepository.commitReservedInventoryToSale(
            item.variant.inventory.id,
            item.quantity,
            confirmed.orderNumber,
            tx
          );
        }
      }

      return confirmed;
    });

    const contact = extractOrderContact(order);
    notificationService
      .sendOrderConfirmation({
        userId: order.userId,
        email: contact.email,
        customerName: contact.customerName,
        orderNumber: updatedOrder.orderNumber,
        totalAmount: Number(order.grandTotal),
        paymentMethod: "RAZORPAY",
      })
      .catch(() => {});
    notificationService
      .sendPaymentSuccess({
        userId: order.userId,
        email: contact.email,
        customerName: contact.customerName,
        orderNumber: updatedOrder.orderNumber,
        amount: Number(order.grandTotal),
        paymentId: dto.razorpayPaymentId,
      })
      .catch(() => {});

    return { alreadyCaptured: false, order: updatedOrder };
  },

  async recordPaymentFailure(dto: {
    orderId: string;
    razorpayOrderId?: string;
    reason?: string;
  }) {
    const order = await paymentRepository.findOrderWithPayments(dto.orderId);
    if (!order) {
      throw new AppError("Order not found.", 404);
    }

    if (order.paymentStatus === PaymentStatus.CAPTURED) {
      return order;
    }

    const updatedOrder = await withTransaction(async (tx) => {
      const targetPayment = order.payments.find(
        (p) => p.status === PaymentStatus.PENDING
      );
      if (targetPayment) {
        await paymentRepository.updatePayment(
          targetPayment.id,
          {
            status: PaymentStatus.FAILED,
            rawResponse: {
              ...(typeof targetPayment.rawResponse === "object" &&
              targetPayment.rawResponse !== null
                ? targetPayment.rawResponse
                : {}),
              failureReason: dto.reason ?? "Payment failed or timed out",
            },
          },
          tx
        );
      }

      return paymentRepository.updateOrderPaymentStatus(
        order.id,
        PaymentStatus.FAILED,
        tx
      );
    });

    const contact = extractOrderContact(order);
    notificationService
      .sendPaymentFailure({
        userId: order.userId,
        email: contact.email,
        customerName: contact.customerName,
        orderNumber: order.orderNumber,
        reason: dto.reason,
      })
      .catch(() => {});

    return updatedOrder;
  },

  async retryPayment(orderId: string, userId?: string) {
    return this.createRazorpayOrder(orderId, userId);
  },

  async getPaymentStatus(orderId: string, userId?: string) {
    const order = await paymentRepository.findOrderWithPayments(orderId);
    if (!order) {
      throw new AppError("Order not found.", 404);
    }
    if (userId && order.userId && order.userId !== userId) {
      throw new AppError("Forbidden", 403);
    }
    return {
      orderId: order.id,
      orderNumber: order.orderNumber,
      orderStatus: order.status,
      paymentStatus: order.paymentStatus,
      payments: order.payments,
    };
  },

  async handleWebhook(params: {
    rawBody: Buffer | undefined;
    signature: string | undefined;
    eventId: string;
    payload: {
      event: string;
      payload?: {
        payment?: {
          entity?: {
            id?: string;
            order_id?: string;
            amount?: number;
            currency?: string;
            method?: string;
            error_description?: string;
          };
        };
        refund?: {
          entity?: {
            id?: string;
            payment_id?: string;
            status?: string;
          };
        };
      };
    };
  }) {
    if (!params.rawBody || !params.signature) {
      throw new AppError("Missing webhook signature or raw body.", 400);
    }

    if (!verifyRazorpayWebhookSignature(params.rawBody, params.signature)) {
      throw new AppError("Invalid webhook signature.", 400, [
        { message: "Webhook signature mismatch", code: "INVALID_WEBHOOK_SIGNATURE" },
      ]);
    }

    // Duplicate webhook prevention
    const existingEvent = await paymentRepository.findWebhookEventByEventId(
      params.eventId
    );
    if (existingEvent) {
      return { duplicate: true, eventId: params.eventId };
    }

    const eventRecord = await paymentRepository.createWebhookEvent({
      provider: PaymentProvider.RAZORPAY,
      eventId: params.eventId,
      eventType: params.payload.event,
      payload: params.payload as unknown as Prisma.InputJsonValue,
    });

    const eventType = params.payload.event;
    const paymentEntity = params.payload.payload?.payment?.entity;
    const refundEntity = params.payload.payload?.refund?.entity;

    if (eventType === "payment.captured" && paymentEntity?.id) {
      const existingPayment = await paymentRepository.findPaymentByProviderId(
        paymentEntity.id
      );
      if (
        existingPayment &&
        existingPayment.status !== PaymentStatus.CAPTURED
      ) {
        await withTransaction(async (tx) => {
          await paymentRepository.updatePayment(
            existingPayment.id,
            {
              status: PaymentStatus.CAPTURED,
              method: paymentEntity.method,
              paidAt: new Date(),
            },
            tx
          );
          await paymentRepository.updateOrderPaymentCaptured(
            existingPayment.orderId,
            `Captured via Razorpay webhook ${params.eventId}`,
            tx
          );
        });
      }
    } else if (eventType === "payment.failed" && paymentEntity?.id) {
      const existingPayment = await paymentRepository.findPaymentByProviderId(
        paymentEntity.id
      );
      if (existingPayment) {
        await paymentRepository.updatePayment(existingPayment.id, {
          status: PaymentStatus.FAILED,
        });
      }
    } else if (
      (eventType === "refund.processed" || eventType === "refund.failed") &&
      refundEntity?.id
    ) {
      const refund = await paymentRepository.findRefundByProviderId(
        refundEntity.id
      );
      if (refund) {
        await paymentRepository.updateRefundStatus(
          refund.id,
          eventType === "refund.processed"
            ? RefundStatus.SUCCEEDED
            : RefundStatus.FAILED
        );
      }
    }

    await paymentRepository.markWebhookEventProcessed(eventRecord.id);
    return { duplicate: false, eventId: params.eventId, eventType };
  },

  async initiateRefund(params: {
    paymentId: string;
    amount: number;
    reason: string;
    returnRequestId?: string;
  }) {
    const payment = await paymentRepository.findPaymentById(params.paymentId);
    if (!payment) {
      throw new AppError("Payment not found.", 404);
    }

    if (
      payment.status !== PaymentStatus.CAPTURED &&
      payment.status !== PaymentStatus.PARTIALLY_REFUNDED
    ) {
      throw new AppError("Only captured payments can be refunded.", 400);
    }

    // A cash order has no gateway to pay back through: the store returns the
    // money itself and this records it
    const isCash = payment.provider === PaymentProvider.COD;
    if (!isCash && !payment.providerPaymentId) {
      throw new AppError("Missing provider payment reference for refund.", 400);
    }

    const alreadyRefunded = payment.refunds
      .filter((r) => r.status !== RefundStatus.FAILED)
      .reduce((sum, r) => sum + Number(r.amount), 0);

    const remaining = Number(payment.amount) - alreadyRefunded;
    if (params.amount > remaining) {
      throw new AppError(
        `Refund amount ₹${params.amount} exceeds remaining refundable amount ₹${remaining.toFixed(2)}.`,
        400
      );
    }

    const rzpRefund = isCash
      ? { id: null, status: "processed" }
      : await razorpayGateway.createRefund({
          providerPaymentId: payment.providerPaymentId!,
          amountPaise: Math.round(params.amount * 100),
          notes: { reason: params.reason },
        });

    const isFullRefund = params.amount >= remaining;

    const refundResult = await withTransaction(async (tx) => {
      const refund = await paymentRepository.createRefund(
        {
          payment: { connect: { id: payment.id } },
          order: { connect: { id: payment.orderId } },
          ...(params.returnRequestId
            ? { returnRequest: { connect: { id: params.returnRequestId } } }
            : {}),
          amount: params.amount.toFixed(2),
          reason: params.reason,
          status:
            rzpRefund.status === "processed"
              ? RefundStatus.SUCCEEDED
              : RefundStatus.PROCESSING,
          providerRefundId: rzpRefund.id,
          processedAt: rzpRefund.status === "processed" ? new Date() : null,
        },
        tx
      );

      await paymentRepository.updatePayment(
        payment.id,
        {
          status: isFullRefund
            ? PaymentStatus.REFUNDED
            : PaymentStatus.PARTIALLY_REFUNDED,
        },
        tx
      );

      await paymentRepository.updateOrderPaymentStatus(
        payment.orderId,
        isFullRefund
          ? PaymentStatus.REFUNDED
          : PaymentStatus.PARTIALLY_REFUNDED,
        tx
      );

      return refund;
    });

    const contact = payment.order ? extractOrderContact(payment.order) : { email: null, customerName: "Customer" };
    notificationService
      .sendRefundStatus({
        userId: payment.order?.userId,
        email: contact.email,
        customerName: contact.customerName,
        orderNumber: payment.order?.orderNumber ?? payment.orderId,
        amount: params.amount,
        status: refundResult.status,
      })
      .catch(() => {});

    return refundResult;
  },
};
