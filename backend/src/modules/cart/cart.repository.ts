import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

export const cartInclude = {
  items: {
    orderBy: { createdAt: "asc" as const },
    include: {
      variant: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              taxRate: true,
              status: true,
              quantityDiscounts: {
                orderBy: { minQuantity: "asc" as const },
                select: { minQuantity: true, discountPercent: true },
              },
              images: {
                where: { isPrimary: true },
                take: 1,
              },
            },
          },
          inventory: true,
        },
      },
    },
  },
} as const;

export const cartRepository = {
  findByUserId(userId: string, db: DbClient = prisma) {
    return db.cart.findUnique({
      where: { userId },
      include: cartInclude,
    });
  },

  findBySessionId(sessionId: string, db: DbClient = prisma) {
    return db.cart.findUnique({
      where: { sessionId },
      include: cartInclude,
    });
  },

  createForUser(userId: string, db: DbClient = prisma) {
    return db.cart.create({
      data: { userId },
      include: cartInclude,
    });
  },

  createForSession(sessionId: string, db: DbClient = prisma) {
    return db.cart.create({
      data: { sessionId },
      include: cartInclude,
    });
  },

  findVariantWithStock(variantId: string, db: DbClient = prisma) {
    return db.productVariant.findUnique({
      where: { id: variantId },
      include: {
        product: true,
        inventory: true,
      },
    });
  },

  findCartItemById(itemId: string, db: DbClient = prisma) {
    return db.cartItem.findUnique({
      where: { id: itemId },
      include: {
        cart: true,
        variant: { include: { inventory: true, product: true } },
      },
    });
  },

  upsertCartItem(
    cartId: string,
    variantId: string,
    quantity: number,
    unitPriceSnapshot: string,
    db: DbClient = prisma
  ) {
    return db.cartItem.upsert({
      where: { cartId_variantId: { cartId, variantId } },
      update: { quantity, unitPriceSnapshot },
      create: { cartId, variantId, quantity, unitPriceSnapshot },
    });
  },

  updateCartItemQuantity(
    itemId: string,
    quantity: number,
    unitPriceSnapshot: string,
    db: DbClient = prisma
  ) {
    return db.cartItem.update({
      where: { id: itemId },
      data: { quantity, unitPriceSnapshot },
    });
  },

  deleteCartItem(itemId: string, db: DbClient = prisma) {
    return db.cartItem.delete({ where: { id: itemId } });
  },

  deleteCart(cartId: string, db: DbClient = prisma) {
    return db.cart.delete({ where: { id: cartId } });
  },

  findCouponByCode(code: string, db: DbClient = prisma) {
    return db.coupon.findUnique({ where: { code: code.toUpperCase() } });
  },

  findPublicCoupons(now: Date, db: DbClient = prisma) {
    return db.coupon.findMany({
      where: {
        isActive: true,
        isPublic: true,
        startsAt: { lte: now },
        expiresAt: { gte: now },
      },
      orderBy: { createdAt: "desc" },
      select: {
        code: true,
        description: true,
        discountType: true,
        discountValue: true,
        minOrderAmount: true,
        maxDiscountAmount: true,
        usageLimit: true,
        usedCount: true,
      },
    });
  },
};
