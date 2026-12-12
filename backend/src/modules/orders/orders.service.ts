import {
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  ShipmentStatus,
  type Prisma,
} from "@prisma/client";
import { AppError } from "../../utils/AppError";
import { buildWhereFilters } from "../../utils/filter";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { withTransaction } from "../../utils/transaction";
import { notificationService, extractOrderContact } from "../notifications/notification.service";
import { inventoryRepository } from "../inventory/inventory.repository";
import { orderRepository } from "./orders.repository";
import { assertValidOrderTransition } from "./orderStateMachine";

type AdminOrder = NonNullable<
  Awaited<ReturnType<typeof orderRepository.findById>>
>;

/** Payment states in which the reserved stock was already counted as sold. */
const PAID_STATUSES: PaymentStatus[] = [
  PaymentStatus.CAPTURED,
  PaymentStatus.PARTIALLY_REFUNDED,
  PaymentStatus.REFUNDED,
];

/** The courier collects the cash at the door, so a delivered COD order is paid. */
async function settleCashOnDelivery(
  order: AdminOrder,
  tx: Prisma.TransactionClient
): Promise<void> {
  const payment = order.payments?.find((p) => p.provider === PaymentProvider.COD);
  if (!payment || PAID_STATUSES.includes(order.paymentStatus)) return;

  for (const item of order.items) {
    if (!item.variant?.inventory) continue;
    await inventoryRepository.finalizeReservedStock(
      item.variant.inventory.id,
      item.quantity,
      order.orderNumber,
      tx
    );
  }
  await orderRepository.markCashCollected(order.id, payment.id, tx);
}

export const orderService = {
  async listAdmin(query: {
    page?: number;
    limit?: number;
    search?: string;
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
  }) {
    const { page, limit, skip } = parsePagination(query);
    const term = query.search?.trim();

    const searchFilter: Prisma.OrderWhereInput | undefined = term
      ? {
          OR: [
            { orderNumber: { contains: term } },
            { guestEmail: { contains: term } },
            { guestPhone: { contains: term } },
            { user: { email: { contains: term } } },
          ],
        }
      : undefined;

    const where = buildWhereFilters(
      {
        status: query.status,
        paymentStatus: query.paymentStatus,
      },
      searchFilter as Record<string, unknown> | undefined
    ) as Prisma.OrderWhereInput;

    const [items, total] = await orderRepository.findMany(where, skip, limit);
    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async getById(id: string) {
    const order = await orderRepository.findById(id);
    if (!order) {
      throw new AppError("Order not found.", 404);
    }
    return order;
  },

  async updateStatus(
    id: string,
    nextStatus: OrderStatus,
    comment?: string,
    adminUserId?: string
  ): Promise<AdminOrder> {
    // Cancelling also has to give the stock back
    if (nextStatus === OrderStatus.CANCELLED) {
      return this.cancelOrder(id, comment || "Cancelled by the store", adminUserId);
    }

    const result = await withTransaction(async (tx) => {
      const order = await orderRepository.findById(id, tx);
      if (!order) {
        throw new AppError("Order not found.", 404);
      }

      assertValidOrderTransition(order.status, nextStatus);
      if (nextStatus === OrderStatus.DELIVERED) {
        await settleCashOnDelivery(order, tx);
      }

      const updated = await orderRepository.updateStatus(
        id,
        order.status,
        nextStatus,
        comment,
        adminUserId,
        tx
      );
      return { order, updated };
    });

    const contact = extractOrderContact(result.order);
    if (nextStatus === OrderStatus.SHIPPED) {
      notificationService
        .sendOrderShipped({
          userId: result.order.userId,
          email: contact.email,
          customerName: contact.customerName,
          orderNumber: result.order.orderNumber,
        })
        .catch(() => {});
    } else if (
      nextStatus === OrderStatus.OUT_FOR_DELIVERY ||
      nextStatus === OrderStatus.DELIVERED
    ) {
      notificationService
        .sendDeliveryUpdate({
          userId: result.order.userId,
          email: contact.email,
          customerName: contact.customerName,
          orderNumber: result.order.orderNumber,
          status: nextStatus,
        })
        .catch(() => {});
    }

    return result.updated;
  },

  async cancelOrder(id: string, reason: string, adminUserId?: string) {
    const result = await withTransaction(async (tx) => {
      const order = await orderRepository.findById(id, tx);
      if (!order) {
        throw new AppError("Order not found.", 404);
      }

      assertValidOrderTransition(order.status, OrderStatus.CANCELLED);

      const wasCaptured = PAID_STATUSES.includes(order.paymentStatus);

      for (const item of order.items) {
        if (!item.variant?.inventory) continue;

        if (wasCaptured) {
          await inventoryRepository.restoreSoldStock(
            item.variant.inventory.id,
            item.quantity,
            order.orderNumber,
            adminUserId,
            tx
          );
        } else {
          await inventoryRepository.releaseReservedStock(
            item.variant.inventory.id,
            item.quantity,
            order.orderNumber,
            `Released on cancellation of ${order.orderNumber}: ${reason}`,
            adminUserId,
            tx
          );
        }
      }

      const updated = await orderRepository.updateStatus(
        id,
        order.status,
        OrderStatus.CANCELLED,
        `Cancelled: ${reason}`,
        adminUserId,
        tx
      );
      return { order, updated };
    });

    const contact = extractOrderContact(result.order);
    notificationService
      .sendOrderCancelled({
        userId: result.order.userId,
        email: contact.email,
        customerName: contact.customerName,
        orderNumber: result.order.orderNumber,
        reason,
      })
      .catch(() => {});

    return result.updated;
  },

  async addFulfillment(
    orderId: string,
    dto: {
      carrier: string;
      trackingNumber: string;
      trackingUrl?: string;
      status: ShipmentStatus;
      location?: string;
      description?: string;
    },
    adminUserId?: string
  ) {
    const result = await withTransaction(async (tx) => {
      const order = await orderRepository.findById(orderId, tx);
      if (!order) {
        throw new AppError("Order not found.", 404);
      }

      const shipment = await orderRepository.createShipment(orderId, dto, tx);

      const targetOrderStatus: OrderStatus | undefined =
        dto.status === ShipmentStatus.DELIVERED
          ? OrderStatus.DELIVERED
          : dto.status === ShipmentStatus.OUT_FOR_DELIVERY
            ? OrderStatus.OUT_FOR_DELIVERY
            : dto.status === ShipmentStatus.IN_TRANSIT
              ? OrderStatus.SHIPPED
              : undefined;

      if (targetOrderStatus && order.status !== targetOrderStatus) {
        assertValidOrderTransition(order.status, targetOrderStatus);
        if (targetOrderStatus === OrderStatus.DELIVERED) {
          await settleCashOnDelivery(order, tx);
        }
        await orderRepository.updateStatus(
          orderId,
          order.status,
          targetOrderStatus,
          `Fulfillment update: ${dto.carrier} (${dto.trackingNumber})`,
          adminUserId,
          tx
        );
      }

      return { order, shipment };
    });

    const contact = extractOrderContact(result.order);
    if (dto.status === ShipmentStatus.IN_TRANSIT) {
      notificationService
        .sendOrderShipped({
          userId: result.order.userId,
          email: contact.email,
          customerName: contact.customerName,
          orderNumber: result.order.orderNumber,
          courierName: dto.carrier,
          awbCode: dto.trackingNumber,
          trackingUrl: dto.trackingUrl,
        })
        .catch(() => {});
    } else if (
      dto.status === ShipmentStatus.OUT_FOR_DELIVERY ||
      dto.status === ShipmentStatus.DELIVERED
    ) {
      notificationService
        .sendDeliveryUpdate({
          userId: result.order.userId,
          email: contact.email,
          customerName: contact.customerName,
          orderNumber: result.order.orderNumber,
          status: dto.status,
        })
        .catch(() => {});
    }

    return result.shipment;
  },

  async generateInvoice(orderId: string) {
    const order = await this.getById(orderId);
    return {
      invoiceNumber: `INV-${order.orderNumber}`,
      issuedAt: new Date().toISOString(),
      orderNumber: order.orderNumber,
      orderStatus: order.status,
      paymentStatus: order.paymentStatus,
      currency: order.currency,
      customer: {
        name:
          (order.shippingAddressSnapshot as { fullName?: string })?.fullName ??
          order.user?.firstName ??
          "Customer",
        email: order.user?.email ?? order.guestEmail ?? null,
        phone: order.user?.phone ?? order.guestPhone ?? null,
      },
      shippingAddress: order.shippingAddressSnapshot,
      billingAddress: order.billingAddressSnapshot,
      lineItems: order.items.map((item) => ({
        sku: item.sku,
        productName: item.productName,
        variantName: item.variantName,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        taxAmount: item.taxAmount,
        totalPrice: item.totalPrice,
      })),
      totals: {
        subtotal: order.subtotal,
        discountTotal: order.discountTotal,
        taxTotal: order.taxTotal,
        shippingTotal: order.shippingTotal,
        grandTotal: order.grandTotal,
      },
    };
  },
};
