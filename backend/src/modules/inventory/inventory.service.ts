import { InventoryMovementType, type Prisma } from "@prisma/client";
import { AppError } from "../../utils/AppError";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { withTransaction } from "../../utils/transaction";
import { inventoryRepository } from "./inventory.repository";

export const inventoryService = {
  async list(query: {
    page?: number;
    limit?: number;
    search?: string;
    lowStockOnly?: boolean;
  }) {
    const { page, limit, skip } = parsePagination(query);
    const term = query.search?.trim();

    const where: Prisma.InventoryWhereInput = term
      ? {
          variant: {
            OR: [
              { sku: { contains: term, mode: "insensitive" } },
              { name: { contains: term, mode: "insensitive" } },
              { product: { name: { contains: term, mode: "insensitive" } } },
            ],
          },
        }
      : {};

    const [rows, total] = await Promise.all([
      inventoryRepository.findMany(where, skip, limit),
      inventoryRepository.count(where),
    ]);

    const mapped = rows.map((inv) => {
      const availableStock = Math.max(0, inv.quantityOnHand - inv.quantityReserved);
      return {
        ...inv,
        availableStock,
        isLowStock: availableStock <= inv.reorderLevel,
      };
    });

    const items = query.lowStockOnly
      ? mapped.filter((i) => i.isLowStock)
      : mapped;

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async getLowStockAlerts() {
    const all = await inventoryRepository.findAllForReport();
    return all
      .map((inv) => ({
        ...inv,
        availableStock: Math.max(0, inv.quantityOnHand - inv.quantityReserved),
      }))
      .filter((inv) => inv.availableStock <= inv.reorderLevel);
  },

  async getReports() {
    const all = await inventoryRepository.findAllForReport();
    let totalOnHand = 0;
    let totalReserved = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    for (const inv of all) {
      const available = Math.max(0, inv.quantityOnHand - inv.quantityReserved);
      totalOnHand += inv.quantityOnHand;
      totalReserved += inv.quantityReserved;
      if (available === 0) outOfStockCount++;
      if (available <= inv.reorderLevel) lowStockCount++;
    }

    return {
      totalSkus: all.length,
      totalOnHand,
      totalReserved,
      totalAvailable: Math.max(0, totalOnHand - totalReserved),
      lowStockCount,
      outOfStockCount,
    };
  },

  async getHistory(
    variantId: string,
    query: { page?: number; limit?: number }
  ) {
    const inv = await inventoryRepository.findByVariantId(variantId);
    if (!inv) {
      throw new AppError("Inventory record not found for variant.", 404);
    }

    const { page, limit, skip } = parsePagination(query);
    const [items, total] = await inventoryRepository.findHistoryByInventoryId(
      inv.id,
      skip,
      limit
    );

    return {
      inventory: {
        ...inv,
        availableStock: Math.max(0, inv.quantityOnHand - inv.quantityReserved),
      },
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  adjustStock(
    dto: {
      variantId: string;
      type: InventoryMovementType;
      quantityDelta: number;
      notes?: string;
    },
    adminUserId?: string
  ) {
    return withTransaction(async (tx) => {
      const inv = await inventoryRepository.findByVariantId(dto.variantId, tx);
      if (!inv) {
        throw new AppError("Inventory record not found for variant.", 404);
      }

      const nextOnHand = inv.quantityOnHand + dto.quantityDelta;
      if (nextOnHand < inv.quantityReserved) {
        throw new AppError(
          `Cannot reduce on-hand stock below currently reserved quantity (${inv.quantityReserved}).`,
          400
        );
      }

      const updated = await inventoryRepository.updateOnHand(
        inv.id,
        nextOnHand,
        undefined,
        undefined,
        tx
      );
      const movement = await inventoryRepository.createMovement(
        {
          inventoryId: inv.id,
          type: dto.type,
          quantityDelta: dto.quantityDelta,
          referenceType: "ADMIN_ADJUSTMENT",
          notes: dto.notes,
          createdById: adminUserId,
        },
        tx
      );

      return {
        inventory: {
          ...updated,
          availableStock: Math.max(
            0,
            updated.quantityOnHand - updated.quantityReserved
          ),
        },
        movement,
      };
    });
  },

  async bulkImport(
    items: Array<{
      sku: string;
      quantityOnHand: number;
      reorderLevel?: number;
      warehouseLocation?: string;
    }>,
    adminUserId?: string
  ) {
    let updatedCount = 0;
    const errors: Array<{ sku: string; message: string }> = [];

    for (const row of items) {
      try {
        await withTransaction(async (tx) => {
          const inv = await inventoryRepository.findBySku(row.sku, tx);
          if (!inv) {
            throw new AppError(`SKU "${row.sku}" not found`, 404);
          }
          if (row.quantityOnHand < inv.quantityReserved) {
            throw new AppError(
              `SKU "${row.sku}" quantityOnHand (${row.quantityOnHand}) < reserved (${inv.quantityReserved})`,
              400
            );
          }

          const delta = row.quantityOnHand - inv.quantityOnHand;
          await inventoryRepository.updateOnHand(
            inv.id,
            row.quantityOnHand,
            row.reorderLevel,
            row.warehouseLocation,
            tx
          );
          if (delta !== 0) {
            await inventoryRepository.createMovement(
              {
                inventoryId: inv.id,
                type: InventoryMovementType.ADJUSTMENT,
                quantityDelta: delta,
                referenceType: "BULK_IMPORT",
                notes: "Bulk inventory import",
                createdById: adminUserId,
              },
              tx
            );
          }
        });
        updatedCount++;
      } catch (err) {
        errors.push({
          sku: row.sku,
          message: err instanceof Error ? err.message : "Import failed",
        });
      }
    }

    return { updatedCount, failedCount: errors.length, errors };
  },

  async releaseExpiredCheckouts() {
    const expiredOrders = await inventoryRepository.findExpiredPendingOrders(
      new Date()
    );

    let releasedOrdersCount = 0;
    for (const order of expiredOrders) {
      await withTransaction(async (tx) => {
        for (const item of order.items) {
          if (item.variant?.inventory) {
            await inventoryRepository.releaseReservedStock(
              item.variant.inventory.id,
              item.quantity,
              order.orderNumber,
              `Released expired checkout ${order.orderNumber}`,
              undefined,
              tx
            );
          }
        }
        await inventoryRepository.markOrderExpiredCancelled(order.id, tx);
      });
      releasedOrdersCount++;
    }

    return { releasedOrdersCount };
  },
};
