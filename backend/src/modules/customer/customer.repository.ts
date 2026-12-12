import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

export const customerRepository = {
  // Addresses
  findAddressesByUserId(userId: string, db: DbClient = prisma) {
    return db.address.findMany({
      where: { userId },
      orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    });
  },

  findAddressById(id: string, db: DbClient = prisma) {
    return db.address.findUnique({ where: { id } });
  },

  clearDefaultAddresses(userId: string, db: DbClient = prisma) {
    return db.address.updateMany({
      where: { userId, isDefault: true },
      data: { isDefault: false },
    });
  },

  createAddress(
    data: Prisma.AddressUncheckedCreateInput,
    db: DbClient = prisma
  ) {
    return db.address.create({ data });
  },

  updateAddress(
    id: string,
    data: Prisma.AddressUncheckedUpdateInput,
    db: DbClient = prisma
  ) {
    return db.address.update({ where: { id }, data });
  },

  deleteAddress(id: string, db: DbClient = prisma) {
    return db.address.delete({ where: { id } });
  },

  // Orders
  findOrdersByUserId(
    userId: string,
    skip: number,
    take: number,
    db: DbClient = prisma
  ) {
    return Promise.all([
      db.order.findMany({
        where: { userId },
        skip,
        take,
        orderBy: { placedAt: "desc" },
        include: {
          items: true,
          shipments: true,
          payments: { select: { provider: true, status: true } },
        },
      }),
      db.order.count({ where: { userId } }),
    ]);
  },

  findOrderById(id: string, db: DbClient = prisma) {
    return db.order.findUnique({
      where: { id },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: "asc" } },
        payments: true,
        returnRequests: {
          orderBy: { requestedAt: "desc" },
          include: { items: true },
        },
        shipments: { include: { trackingEvents: true } },
      },
    });
  },

  // Returns
  findReturnsByUserId(userId: string, db: DbClient = prisma) {
    return db.returnRequest.findMany({
      where: { userId },
      orderBy: { requestedAt: "desc" },
      include: { items: true, order: { select: { orderNumber: true } } },
    });
  },

  createReturnRequest(
    data: Prisma.ReturnRequestCreateInput,
    db: DbClient = prisma
  ) {
    return db.returnRequest.create({
      data,
      include: { items: true },
    });
  },

  // Reviews
  findReviewsByUserId(userId: string, db: DbClient = prisma) {
    return db.review.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      include: { product: { select: { id: true, name: true, slug: true } } },
    });
  },

  findDeliveredOrderForProduct(
    userId: string,
    productId: string,
    db: DbClient = prisma
  ) {
    return db.order.findFirst({
      where: {
        userId,
        status: "DELIVERED",
        items: { some: { productId } },
      },
      select: { id: true },
    });
  },

  upsertReview(
    userId: string,
    productId: string,
    data: {
      orderId?: string;
      rating: number;
      title?: string;
      comment?: string;
      isVerifiedPurchase: boolean;
    },
    db: DbClient = prisma
  ) {
    return db.review.upsert({
      where: { productId_userId: { productId, userId } },
      update: {
        rating: data.rating,
        title: data.title,
        comment: data.comment,
      },
      create: {
        userId,
        productId,
        orderId: data.orderId,
        rating: data.rating,
        title: data.title,
        comment: data.comment,
        isVerifiedPurchase: data.isVerifiedPurchase,
      },
    });
  },
};
