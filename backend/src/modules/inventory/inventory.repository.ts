import {
  InventoryMovementType,
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  type Prisma,
} from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";

type DbClient = Prisma.TransactionClient | typeof prisma;

export const inventoryRepository = {
  findMany(
    where: Prisma.InventoryWhereInput,
    skip: number,
    take: number,
    db: DbClient = prisma
  ) {
    return db.inventory.findMany({
      where,
      skip,
      take,
      orderBy: { variant: { sku: "asc" } },
      include: {
        variant: {
          include: {
            product: {
              select: { id: true, name: true, slug: true, sku: true, costPrice: true },
            },
          },
        },
      },
    });
  },

  count(where: Prisma.InventoryWhereInput, db: DbClient = prisma) {
    return db.inventory.count({ where });
  },

  findAllForReport(db: DbClient = prisma) {
    return db.inventory.findMany({
      include: {
        variant: {
          select: {
            id: true,
            sku: true,
            name: true,
            price: true,
            costPrice: true,
            product: { select: { name: true, costPrice: true } },
          },
        },
      },
    });
  },

  findAllMovements(
    where: Prisma.InventoryMovementWhereInput,
    skip: number,
    take: number,
    db: DbClient = prisma
  ) {
    return Promise.all([
      db.inventoryMovement.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: {
          createdBy: { select: { id: true, email: true, firstName: true } },
          inventory: {
            select: {
              variant: {
                select: {
                  sku: true,
                  name: true,
                  product: { select: { name: true } },
                },
              },
            },
          },
        },
      }),
      db.inventoryMovement.count({ where }),
    ]);
  },

  findByVariantId(variantId: string, db: DbClient = prisma) {
    return db.inventory.findUnique({
      where: { variantId },
      include: { variant: true },
    });
  },

  findBySku(sku: string, db: DbClient = prisma) {
    return db.inventory.findFirst({
      where: { variant: { sku } },
      include: { variant: true },
    });
  },

  findHistoryByInventoryId(
    inventoryId: string,
    skip: number,
    take: number,
    db: DbClient = prisma
  ) {
    return Promise.all([
      db.inventoryMovement.findMany({
        where: { inventoryId },
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: {
          createdBy: { select: { id: true, email: true, firstName: true } },
        },
      }),
      db.inventoryMovement.count({ where: { inventoryId } }),
    ]);
  },

  /**
   * Atomic conditional update preventing overselling under concurrent requests.
   */
  async reserveStockConditionally(
    inventoryId: string,
    quantity: number,
    orderNumber: string,
    userId?: string,
    db: DbClient = prisma
  ) {
    const affectedRows = await db.$executeRaw`
      UPDATE inventories
      SET quantity_reserved = quantity_reserved + ${quantity},
          updated_at = NOW()
      WHERE id = ${inventoryId}
        AND (quantity_on_hand - quantity_reserved) >= ${quantity}
    `;

    if (Number(affectedRows) === 0) {
      throw new AppError(
        "Insufficient available stock (oversell prevented).",
        409,
        [{ field: "quantity", message: "Out of stock", code: "OUT_OF_STOCK" }]
      );
    }

    return db.inventoryMovement.create({
      data: {
        inventoryId,
        type: InventoryMovementType.RESERVE,
        quantityDelta: -quantity,
        referenceType: "ORDER",
        referenceId: orderNumber,
        notes: `Reserved for order ${orderNumber}`,
        createdById: userId,
      },
    });
  },

  /**
   * Releases reserved stock when checkout expires or payment fails/cancels.
   */
  async releaseReservedStock(
    inventoryId: string,
    quantity: number,
    orderNumber: string,
    notes: string,
    userId?: string,
    db: DbClient = prisma
  ) {
    await db.$executeRaw`
      UPDATE inventories
      SET quantity_reserved = GREATEST(0, quantity_reserved - ${quantity}),
          updated_at = NOW()
      WHERE id = ${inventoryId}
    `;

    return db.inventoryMovement.create({
      data: {
        inventoryId,
        type: InventoryMovementType.RELEASE,
        quantityDelta: quantity,
        referenceType: "ORDER",
        referenceId: orderNumber,
        notes,
        createdById: userId,
      },
    });
  },

  /**
   * Finalizes reserved stock on payment capture, preventing duplicate deduction.
   */
  async finalizeReservedStock(
    inventoryId: string,
    quantity: number,
    orderNumber: string,
    db: DbClient = prisma
  ) {
    const existingSale = await db.inventoryMovement.findFirst({
      where: {
        inventoryId,
        type: InventoryMovementType.SALE,
        referenceType: "ORDER",
        referenceId: orderNumber,
      },
    });

    if (existingSale) {
      return existingSale;
    }

    await db.$executeRaw`
      UPDATE inventories
      SET quantity_on_hand = GREATEST(0, quantity_on_hand - ${quantity}),
          quantity_reserved = GREATEST(0, quantity_reserved - ${quantity}),
          updated_at = NOW()
      WHERE id = ${inventoryId}
    `;

    return db.inventoryMovement.create({
      data: {
        inventoryId,
        type: InventoryMovementType.SALE,
        quantityDelta: -quantity,
        referenceType: "ORDER",
        referenceId: orderNumber,
        notes: `Finalized sale for order ${orderNumber}`,
      },
    });
  },

  /**
   * Restores on-hand stock for cancelled paid orders.
   */
  async restoreSoldStock(
    inventoryId: string,
    quantity: number,
    orderNumber: string,
    userId?: string,
    db: DbClient = prisma
  ) {
    await db.inventory.update({
      where: { id: inventoryId },
      data: { quantityOnHand: { increment: quantity } },
    });

    return db.inventoryMovement.create({
      data: {
        inventoryId,
        type: InventoryMovementType.RETURN,
        quantityDelta: quantity,
        referenceType: "ORDER_CANCEL",
        referenceId: orderNumber,
        notes: `Restored stock from cancelled order ${orderNumber}`,
        createdById: userId,
      },
    });
  },

  updateOnHand(
    inventoryId: string,
    nextOnHand: number,
    reorderLevel?: number,
    warehouseLocation?: string,
    db: DbClient = prisma
  ) {
    return db.inventory.update({
      where: { id: inventoryId },
      data: {
        quantityOnHand: nextOnHand,
        ...(reorderLevel !== undefined && { reorderLevel }),
        ...(warehouseLocation !== undefined && { warehouseLocation }),
      },
    });
  },

  createMovement(
    data: Prisma.InventoryMovementUncheckedCreateInput,
    db: DbClient = prisma
  ) {
    return db.inventoryMovement.create({ data });
  },

  findExpiredPendingOrders(now: Date, db: DbClient = prisma) {
    return db.order.findMany({
      where: {
        status: OrderStatus.PENDING,
        paymentStatus: { in: [PaymentStatus.PENDING, PaymentStatus.FAILED] },
        checkoutExpiresAt: { lt: now },
        // Cash on Delivery is paid at the door, so it never expires
        payments: { none: { provider: PaymentProvider.COD } },
      },
      include: {
        items: {
          include: {
            variant: { include: { inventory: true } },
          },
        },
      },
    });
  },

  markOrderExpiredCancelled(orderId: string, db: DbClient = prisma) {
    return db.order.update({
      where: { id: orderId },
      data: {
        status: OrderStatus.CANCELLED,
        statusHistory: {
          create: {
            fromStatus: OrderStatus.PENDING,
            toStatus: OrderStatus.CANCELLED,
            comment: "Checkout expired; reserved stock released",
          },
        },
      },
    });
  },
};
