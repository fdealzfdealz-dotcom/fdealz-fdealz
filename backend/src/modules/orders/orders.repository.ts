import type { OrderStatus, Prisma, ShipmentStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

const orderDetailInclude = {
  user: {
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      customerProfile: { select: { customerNumber: true } },
    },
  },
  items: {
    include: {
      variant: {
        include: {
          inventory: true,
          attributes: { include: { attribute: true } },
        },
      },
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          categories: {
            select: { category: { select: { id: true, name: true } } },
          },
        },
      },
    },
  },
  payments: { include: { refunds: { orderBy: { createdAt: "desc" as const } } } },
  statusHistory: { orderBy: { createdAt: "asc" as const } },
  shipments: { include: { trackingEvents: { orderBy: { occurredAt: "asc" as const } } } },
  returnRequests: {
    include: { items: true, refunds: true },
    orderBy: { requestedAt: "desc" as const },
  },
} as const;

export const orderRepository = {
  findMany(
    where: Prisma.OrderWhereInput,
    skip: number,
    take: number,
    db: DbClient = prisma
  ) {
    return Promise.all([
      db.order.findMany({
        where,
        skip,
        take,
        orderBy: { placedAt: "desc" },
        include: orderDetailInclude,
      }),
      db.order.count({ where }),
    ]);
  },

  findById(id: string, db: DbClient = prisma) {
    return db.order.findUnique({
      where: { id },
      include: orderDetailInclude,
    });
  },

  findAllForExport(where: Prisma.OrderWhereInput, db: DbClient = prisma) {
    return db.order.findMany({
      where,
      take: 5000,
      orderBy: { placedAt: "desc" },
      include: orderDetailInclude,
    });
  },

  updateNotes(id: string, notes: string, db: DbClient = prisma) {
    return db.order.update({
      where: { id },
      data: { notes },
      include: orderDetailInclude,
    });
  },

  updateStatus(
    id: string,
    fromStatus: OrderStatus,
    toStatus: OrderStatus,
    comment?: string,
    changedById?: string,
    db: DbClient = prisma
  ) {
    return db.order.update({
      where: { id },
      data: {
        status: toStatus,
        statusHistory: {
          create: {
            fromStatus,
            toStatus,
            comment,
            changedById,
          },
        },
      },
      include: orderDetailInclude,
    });
  },

  async markCashCollected(
    orderId: string,
    paymentId: string,
    db: DbClient = prisma
  ) {
    await db.payment.update({
      where: { id: paymentId },
      data: { status: "CAPTURED", paidAt: new Date() },
    });
    await db.order.update({
      where: { id: orderId },
      data: { paymentStatus: "CAPTURED" },
    });
  },

  createShipment(
    orderId: string,
    data: {
      carrier: string;
      trackingNumber: string;
      trackingUrl?: string;
      status: ShipmentStatus;
      location?: string;
      description?: string;
    },
    db: DbClient = prisma
  ) {
    return db.shipment.create({
      data: {
        orderId,
        carrier: data.carrier,
        trackingNumber: data.trackingNumber,
        trackingUrl: data.trackingUrl,
        status: data.status,
        shippedAt: data.status === "IN_TRANSIT" ? new Date() : null,
        deliveredAt: data.status === "DELIVERED" ? new Date() : null,
        trackingEvents: {
          create: {
            status: data.status,
            location: data.location,
            description: data.description ?? `Shipment marked as ${data.status}`,
            occurredAt: new Date(),
          },
        },
      },
      include: { trackingEvents: true },
    });
  },
};
