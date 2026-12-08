import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { inventoryRepository } from "../inventory/inventory.repository";

type DbClient = Prisma.TransactionClient | typeof prisma;

export const checkoutRepository = {
  findOrderByIdempotencyKey(
    idempotencyKey: string,
    db: DbClient = prisma
  ) {
    return db.order.findUnique({
      where: { idempotencyKey },
      include: { items: true, payments: true },
    });
  },

  reserveInventory(
    inventoryId: string,
    quantity: number,
    orderNumber: string,
    userId?: string,
    db: DbClient = prisma
  ) {
    return inventoryRepository.reserveStockConditionally(
      inventoryId,
      quantity,
      orderNumber,
      userId,
      db
    );
  },

  createOrder(data: Prisma.OrderCreateInput, db: DbClient = prisma) {
    return db.order.create({
      data,
      include: {
        items: true,
        payments: true,
        statusHistory: true,
      },
    });
  },

  incrementCouponUsage(couponId: string, db: DbClient = prisma) {
    return db.coupon.update({
      where: { id: couponId },
      data: { usedCount: { increment: 1 } },
    });
  },

  clearCartItems(cartId: string, db: DbClient = prisma) {
    return db.cartItem.deleteMany({ where: { cartId } });
  },
};
