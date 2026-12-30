import { InventoryMovementType, type Prisma } from "@prisma/client";
import { AppError } from "../../utils/AppError";
import { recordAdminAudit } from "../../utils/auditLog";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { withTransaction } from "../../utils/transaction";
import { inventoryRepository } from "./inventory.repository";

export const inventoryService = {
  async list(query: {
    page?: number;
    limit?: number;
    search?: string;
    lowStockOnly?: boolean;
    stockFilter?: "all" | "in_stock" | "low_stock" | "out_of_stock";
  }) {
    const { page, limit, skip } = parsePagination(query);
    const term = query.search?.trim();

    const where: Prisma.InventoryWhereInput = term
      ? {
          variant: {
            OR: [
              { sku: { contains: term } },
              { name: { contains: term } },
              { product: { name: { contains: term } } },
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
      const unitCost = Number(
        inv.variant.costPrice ?? inv.variant.product.costPrice ?? 0
      );
      const sellingPrice = Number(inv.variant.price ?? 0);
      return {
        ...inv,
        availableStock,
        isOutOfStock: availableStock === 0,
        isLowStock: availableStock <= inv.reorderLevel,
        unitCost: unitCost.toFixed(2),
        sellingPrice: sellingPrice.toFixed(2),
        stockValuation: (inv.quantityOnHand * unitCost).toFixed(2),
        retailValuation: (inv.quantityOnHand * sellingPrice).toFixed(2),
      };
    });

    const filterMode = query.stockFilter ?? (query.lowStockOnly ? "low_stock" : "all");
    const items =
      filterMode === "low_stock"
        ? mapped.filter((i) => i.isLowStock && !i.isOutOfStock)
        : filterMode === "out_of_stock"
          ? mapped.filter((i) => i.isOutOfStock)
          : filterMode === "in_stock"
            ? mapped.filter((i) => i.availableStock > 0)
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
    let totalInventoryValuation = 0;
    let totalRetailValuation = 0;

    for (const inv of all) {
      const available = Math.max(0, inv.quantityOnHand - inv.quantityReserved);
      const unitCost = Number(
        inv.variant.costPrice ?? inv.variant.product.costPrice ?? 0
      );
      const sellingPrice = Number(inv.variant.price ?? 0);
      totalOnHand += inv.quantityOnHand;
      totalReserved += inv.quantityReserved;
      totalInventoryValuation += inv.quantityOnHand * unitCost;
      totalRetailValuation += inv.quantityOnHand * sellingPrice;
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
      totalInventoryValuation: totalInventoryValuation.toFixed(2),
      totalRetailValuation: totalRetailValuation.toFixed(2),
    };
  },

  async getAllMovements(query: {
    page?: number;
    limit?: number;
    type?: InventoryMovementType;
    search?: string;
  }) {
    const { page, limit, skip } = parsePagination(query);
    const term = query.search?.trim();
    const where: Prisma.InventoryMovementWhereInput = {
      ...(query.type && { type: query.type }),
      ...(term && {
        OR: [
          { notes: { contains: term } },
          { referenceId: { contains: term } },
          {
            inventory: {
              variant: {
                OR: [
                  { sku: { contains: term } },
                  { product: { name: { contains: term } } },
                ],
              },
            },
          },
        ],
      }),
    };
    const [items, total] = await inventoryRepository.findAllMovements(
      where,
      skip,
      limit
    );
    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async exportReport(format: "csv" | "xlsx") {
    const all = await inventoryRepository.findAllForReport();
    const headers = [
      "SKU",
      "Product",
      "Variant",
      "On Hand",
      "Reserved",
      "Available",
      "Reorder Level",
      "Purchase Cost",
      "Selling Price",
      "Cost Valuation",
      "Retail Valuation",
      "Status",
    ];

    const rows = all.map((inv) => {
      const available = Math.max(0, inv.quantityOnHand - inv.quantityReserved);
      const unitCost = Number(
        inv.variant.costPrice ?? inv.variant.product.costPrice ?? 0
      );
      const sellingPrice = Number(inv.variant.price ?? 0);
      const status =
        available === 0
          ? "Out of Stock"
          : available <= inv.reorderLevel
            ? "Low Stock"
            : "In Stock";
      return [
        inv.variant.sku,
        inv.variant.product.name,
        inv.variant.name,
        inv.quantityOnHand,
        inv.quantityReserved,
        available,
        inv.reorderLevel,
        unitCost.toFixed(2),
        sellingPrice.toFixed(2),
        (inv.quantityOnHand * unitCost).toFixed(2),
        (inv.quantityOnHand * sellingPrice).toFixed(2),
        status,
      ];
    });

    if (format === "xlsx") {
      const escXml = (v: unknown) =>
        String(v ?? "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");
      const headerXml = headers
        .map((h) => `<Cell><Data ss:Type="String">${escXml(h)}</Data></Cell>`)
        .join("");
      const bodyXml = rows
        .map(
          (r) =>
            `<Row>${r
              .map((c) => `<Cell><Data ss:Type="String">${escXml(c)}</Data></Cell>`)
              .join("")}</Row>`
        )
        .join("");
      return {
        content: `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Inventory">
    <Table><Row>${headerXml}</Row>${bodyXml}</Table>
  </Worksheet>
</Workbook>`,
        contentType: "application/vnd.ms-excel; charset=utf-8",
        filename: `fdealz-inventory-${new Date().toISOString().slice(0, 10)}.xls`,
      };
    }

    const escCsv = (v: unknown) => {
      const s = String(v ?? "");
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return {
      content: [
        headers.map(escCsv).join(","),
        ...rows.map((r) => r.map(escCsv).join(",")),
      ].join("\n"),
      contentType: "text/csv; charset=utf-8",
      filename: `fdealz-inventory-${new Date().toISOString().slice(0, 10)}.csv`,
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

      void recordAdminAudit({
        adminUserId,
        action: "STOCK_ADJUSTED",
        entityType: "INVENTORY",
        entityId: dto.variantId,
        changes: {
          type: dto.type,
          quantityDelta: dto.quantityDelta,
          previousOnHand: inv.quantityOnHand,
          newOnHand: nextOnHand,
          notes: dto.notes,
        },
      });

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
