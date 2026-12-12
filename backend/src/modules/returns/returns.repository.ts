import { PaymentStatus, type Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

const returnInclude = {
  items: {
    include: {
      orderItem: true,
    },
  },
  order: {
    include: {
      payments: {
        where: {
          status: {
            in: [PaymentStatus.CAPTURED, PaymentStatus.PARTIALLY_REFUNDED],
          },
        },
      },
    },
  },
  user: { select: { id: true, email: true, firstName: true, lastName: true } },
  refunds: true,
} satisfies Prisma.ReturnRequestInclude;

export const returnsRepository = {
  findMany(
    where: Prisma.ReturnRequestWhereInput,
    skip: number,
    take: number,
    db: DbClient = prisma
  ) {
    return Promise.all([
      db.returnRequest.findMany({
        where,
        skip,
        take,
        orderBy: { requestedAt: "desc" },
        include: returnInclude,
      }),
      db.returnRequest.count({ where }),
    ]);
  },

  findById(id: string, db: DbClient = prisma) {
    return db.returnRequest.findUnique({
      where: { id },
      include: returnInclude,
    });
  },

  findOrderForReturn(orderId: string, db: DbClient = prisma) {
    return db.order.findUnique({
      where: { id: orderId },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, isReturnable: true, returnWindowDays: true } },
          },
        },
        shipments: { orderBy: { deliveredAt: "desc" }, take: 1 },
        statusHistory: { where: { toStatus: "DELIVERED" }, take: 1 },
        returnRequests: {
          where: { status: { notIn: ["REJECTED", "CANCELLED"] } },
          select: { items: { select: { orderItemId: true, quantity: true } } },
        },
      },
    });
  },

  findReturnWindowSetting(db: DbClient = prisma) {
    return db.storeSetting.findUnique({
      where: { key: "return_window_days" },
    });
  },

  upsertReturnWindowSetting(days: number, adminUserId?: string, db: DbClient = prisma) {
    return db.storeSetting.upsert({
      where: { key: "return_window_days" },
      update: { value: { days }, updatedById: adminUserId },
      create: {
        key: "return_window_days",
        value: { days },
        group: "after_sales",
        description: "Default return window in days after delivery",
        updatedById: adminUserId,
      },
    });
  },

  createReturn(data: Prisma.ReturnRequestCreateInput, db: DbClient = prisma) {
    return db.returnRequest.create({
      data,
      include: returnInclude,
    });
  },

  updateReturn(
    id: string,
    data: Prisma.ReturnRequestUpdateInput,
    db: DbClient = prisma
  ) {
    return db.returnRequest.update({
      where: { id },
      data,
      include: returnInclude,
    });
  },
};
