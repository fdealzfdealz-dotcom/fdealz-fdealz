import type { Prisma, ShipmentStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

export const shiprocketRepository = {
  findAllShipments(skip: number, take: number, db: DbClient = prisma) {
    return Promise.all([
      db.shipment.findMany({
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: {
          order: { select: { id: true, orderNumber: true, status: true } },
          trackingEvents: { orderBy: { occurredAt: "desc" } },
        },
      }),
      db.shipment.count(),
    ]);
  },

  findOrderForShipment(orderId: string, db: DbClient = prisma) {
    return db.order.findUnique({
      where: { id: orderId },
      include: {
        user: true,
        items: true,
        shipments: true,
        payments: true,
      },
    });
  },

  findShipmentById(id: string, db: DbClient = prisma) {
    return db.shipment.findUnique({
      where: { id },
      include: {
        order: true,
        trackingEvents: { orderBy: { occurredAt: "desc" } },
      },
    });
  },

  findCustomerOrderShipments(orderId: string, db: DbClient = prisma) {
    return db.order.findUnique({
      where: { id: orderId },
      select: {
        id: true,
        orderNumber: true,
        userId: true,
        status: true,
        shipments: {
          include: {
            trackingEvents: { orderBy: { occurredAt: "desc" } },
          },
        },
      },
    });
  },

  createShipment(data: Prisma.ShipmentCreateInput, db: DbClient = prisma) {
    return db.shipment.create({
      data,
      include: { trackingEvents: true },
    });
  },

  updateShipment(
    id: string,
    data: Prisma.ShipmentUpdateInput,
    db: DbClient = prisma
  ) {
    return db.shipment.update({
      where: { id },
      data,
      include: { trackingEvents: { orderBy: { occurredAt: "desc" } } },
    });
  },

  replaceTrackingEvents(
    shipmentId: string,
    events: Array<{
      status: ShipmentStatus;
      location?: string;
      description: string;
      occurredAt: Date;
    }>,
    db: DbClient = prisma
  ) {
    return db.shipment.update({
      where: { id: shipmentId },
      data: {
        trackingEvents: {
          deleteMany: {},
          create: events,
        },
      },
      include: { trackingEvents: { orderBy: { occurredAt: "desc" } } },
    });
  },
};
