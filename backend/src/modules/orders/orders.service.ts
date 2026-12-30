import { orderSearchFilter } from "./orderSearch";
import {
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  ShipmentStatus,
  type Prisma,
} from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { recordAdminAudit } from "../../utils/auditLog";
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

export interface AdminOrderListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: OrderStatus;
  paymentStatus?: PaymentStatus;
  paymentMethod?: PaymentProvider;
  startDate?: string;
  endDate?: string;
  product?: string;
  categoryId?: string;
  customer?: string;
  minAmount?: number;
  maxAmount?: number;
  location?: string;
  shipmentStatus?: ShipmentStatus;
}

async function buildAdminOrderWhere(
  query: AdminOrderListQuery
): Promise<Prisma.OrderWhereInput> {
  const conditions: Prisma.OrderWhereInput[] = [
    { orderNumber: { not: { startsWith: "CHK-" } } },
  ];

  const term = query.search?.trim();
  if (term) {
    conditions.push(orderSearchFilter(term));
  }

  const baseWhere = buildWhereFilters({
    status: query.status,
    paymentStatus: query.paymentStatus,
  }) as Prisma.OrderWhereInput;
  if (Object.keys(baseWhere).length > 0) {
    conditions.push(baseWhere);
  }

  if (query.paymentMethod) {
    conditions.push({
      payments: { some: { provider: query.paymentMethod } },
    });
  }

  if (query.startDate || query.endDate) {
    const start = query.startDate ? new Date(query.startDate) : undefined;
    const end = query.endDate ? new Date(query.endDate) : undefined;
    conditions.push({
      placedAt: {
        ...(start && !Number.isNaN(start.getTime()) && { gte: start }),
        ...(end && !Number.isNaN(end.getTime()) && { lte: end }),
      },
    });
  }

  if (query.product?.trim()) {
    const p = query.product.trim();
    conditions.push({
      items: {
        some: {
          OR: [
            { productName: { contains: p } },
            { sku: { contains: p } },
            { productId: p },
          ],
        },
      },
    });
  }

  if (query.categoryId?.trim()) {
    const cat = query.categoryId.trim();
    conditions.push({
      items: {
        some: {
          product: {
            categories: { some: { categoryId: cat } },
          },
        },
      },
    });
  }

  if (query.customer?.trim()) {
    const c = query.customer.trim();
    conditions.push({
      OR: [
        { user: { email: { contains: c } } },
        { user: { firstName: { contains: c } } },
        { user: { lastName: { contains: c } } },
        { user: { phone: { contains: c } } },
        { user: { customerProfile: { customerNumber: { contains: c } } } },
        { guestEmail: { contains: c } },
        { guestPhone: { contains: c } },
      ],
    });
  }

  if (query.minAmount !== undefined || query.maxAmount !== undefined) {
    conditions.push({
      grandTotal: {
        ...(query.minAmount !== undefined && { gte: query.minAmount }),
        ...(query.maxAmount !== undefined && { lte: query.maxAmount }),
      },
    });
  }

  if (query.shipmentStatus) {
    conditions.push({
      shipments: { some: { status: query.shipmentStatus } },
    });
  }

  if (query.location?.trim()) {
    const locPattern = `%${query.location.trim().toLowerCase()}%`;
    const rows = await prisma.$queryRaw<Array<{ id: string }>>`
      SELECT id FROM orders
      WHERE LOWER(CAST(shipping_address_snapshot AS CHAR)) LIKE ${locPattern}
    `;
    conditions.push({
      id: { in: rows.map((r) => r.id) },
    });
  }

  return { AND: conditions };
}

function escapeCsv(val: unknown): string {
  const s = String(val ?? "");
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function escapeXml(val: unknown): string {
  return String(val ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export const orderService = {
  async listAdmin(query: AdminOrderListQuery) {
    const { page, limit, skip } = parsePagination(query);
    const where = await buildAdminOrderWhere(query);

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
    void recordAdminAudit({
      adminUserId,
      action: "ORDER_STATUS_UPDATED",
      entityType: "ORDER",
      entityId: id,
      changes: {
        orderNumber: result.order.orderNumber,
        fromStatus: result.order.status,
        toStatus: nextStatus,
        comment,
      },
    });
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
    void recordAdminAudit({
      adminUserId,
      action: "ORDER_CANCELLED",
      entityType: "ORDER",
      entityId: id,
      changes: {
        orderNumber: result.order.orderNumber,
        reason,
      },
    });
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

  async updateNotes(id: string, notes: string) {
    await this.getById(id);
    return orderRepository.updateNotes(id, notes);
  },

  async notifyCustomer(id: string, customMessage?: string) {
    const order = await this.getById(id);
    const contact = extractOrderContact(order);
    if (!contact.email && !order.userId) {
      throw new AppError("No customer email or user account found for this order.", 400);
    }

    if (order.status === OrderStatus.SHIPPED) {
      const latestShipment = order.shipments?.[0];
      await notificationService.sendOrderShipped({
        userId: order.userId,
        email: contact.email,
        customerName: contact.customerName,
        orderNumber: order.orderNumber,
        courierName: latestShipment?.carrier,
        awbCode: latestShipment?.trackingNumber ?? undefined,
        trackingUrl: latestShipment?.trackingUrl ?? undefined,
      });
    } else if (order.status === OrderStatus.CANCELLED) {
      await notificationService.sendOrderCancelled({
        userId: order.userId,
        email: contact.email,
        customerName: contact.customerName,
        orderNumber: order.orderNumber,
        reason: customMessage || "Order cancelled",
      });
    } else {
      await notificationService.sendDeliveryUpdate({
        userId: order.userId,
        email: contact.email,
        customerName: contact.customerName,
        orderNumber: order.orderNumber,
        status: customMessage ? `${order.status} (${customMessage})` : order.status,
      });
    }

    return { notified: true, email: contact.email };
  },

  async bulkUpdateStatus(
    orderIds: string[],
    nextStatus: OrderStatus,
    comment?: string,
    adminUserId?: string
  ) {
    const updated: string[] = [];
    const failed: Array<{ id: string; reason: string }> = [];

    for (const id of orderIds) {
      try {
        await this.updateStatus(id, nextStatus, comment, adminUserId);
        updated.push(id);
      } catch (err) {
        failed.push({
          id,
          reason: err instanceof Error ? err.message : "Failed to update",
        });
      }
    }

    return {
      updatedCount: updated.length,
      failedCount: failed.length,
      updated,
      failed,
    };
  },

  async exportOrders(
    query: AdminOrderListQuery,
    format: "csv" | "xlsx"
  ): Promise<{ content: string; contentType: string; filename: string }> {
    const where = await buildAdminOrderWhere(query);
    const orders = await orderRepository.findAllForExport(where);

    const headers = [
      "Order Number",
      "Placed At",
      "Customer Name",
      "Customer Email",
      "Customer Phone",
      "Order Status",
      "Payment Method",
      "Payment Status",
      "Coupon",
      "Subtotal",
      "Discount",
      "Shipping",
      "GST",
      "Grand Total",
      "Shipping City",
      "Shipping State",
      "Shipping Pincode",
      "Courier",
      "Tracking Number",
      "Items",
    ];

    const rows = orders.map((o) => {
      const snap = (o.shippingAddressSnapshot ?? {}) as Record<string, string>;
      const payment = o.payments?.[0];
      const shipment = o.shipments?.[0];
      const itemsText = o.items
        .map((i) => `${i.productName}${i.variantName ? ` (${i.variantName})` : ""} x${i.quantity}`)
        .join("; ");

      return [
        o.orderNumber,
        o.placedAt.toISOString(),
        snap.fullName ??
          ([o.user?.firstName, o.user?.lastName].filter(Boolean).join(" ") || "Guest"),
        o.user?.email ?? o.guestEmail ?? "",
        snap.mobile ?? o.user?.phone ?? o.guestPhone ?? "",
        o.status,
        payment?.provider ?? "",
        o.paymentStatus,
        o.couponCode ?? "",
        Number(o.subtotal).toFixed(2),
        Number(o.discountTotal).toFixed(2),
        Number(o.shippingTotal).toFixed(2),
        Number(o.taxTotal).toFixed(2),
        Number(o.grandTotal).toFixed(2),
        snap.city ?? "",
        snap.state ?? "",
        snap.postalCode ?? "",
        shipment?.carrier ?? "",
        shipment?.trackingNumber ?? shipment?.awbCode ?? "",
        itemsText,
      ];
    });

    if (format === "xlsx") {
      const headerXml = headers
        .map((h) => `<Cell><Data ss:Type="String">${escapeXml(h)}</Data></Cell>`)
        .join("");
      const bodyXml = rows
        .map(
          (r) =>
            `<Row>${r
              .map((cell) => `<Cell><Data ss:Type="String">${escapeXml(cell)}</Data></Cell>`)
              .join("")}</Row>`
        )
        .join("");
      const xml = `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
  xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Orders">
    <Table>
      <Row>${headerXml}</Row>
      ${bodyXml}
    </Table>
  </Worksheet>
</Workbook>`;
      return {
        content: xml,
        contentType: "application/vnd.ms-excel; charset=utf-8",
        filename: `fdealz-orders-${new Date().toISOString().slice(0, 10)}.xls`,
      };
    }

    const csvLines = [
      headers.map(escapeCsv).join(","),
      ...rows.map((r) => r.map(escapeCsv).join(",")),
    ];
    return {
      content: csvLines.join("\n"),
      contentType: "text/csv; charset=utf-8",
      filename: `fdealz-orders-${new Date().toISOString().slice(0, 10)}.csv`,
    };
  },
};
