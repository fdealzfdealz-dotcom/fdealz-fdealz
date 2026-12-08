import { InventoryMovementType } from "@prisma/client";
import { z } from "zod";

export const listInventorySchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    search: z.string().trim().optional(),
    lowStockOnly: z
      .enum(["true", "false"])
      .optional()
      .transform((val) => val === "true"),
  }),
});

export const variantIdParamSchema = z.object({
  params: z.object({
    variantId: z.string().uuid("Invalid variant ID"),
  }),
});

export const adjustInventorySchema = z.object({
  body: z.object({
    variantId: z.string().uuid("Invalid variant ID"),
    type: z.enum([
      InventoryMovementType.RESTOCK,
      InventoryMovementType.ADJUSTMENT,
      InventoryMovementType.RETURN,
    ]),
    quantityDelta: z.coerce.number().int().refine((n) => n !== 0, {
      message: "quantityDelta cannot be zero",
    }),
    notes: z.string().trim().max(500).optional(),
  }),
});

export const bulkImportInventorySchema = z.object({
  body: z.object({
    items: z
      .array(
        z.object({
          sku: z.string().trim().min(1),
          quantityOnHand: z.coerce.number().int().min(0),
          reorderLevel: z.coerce.number().int().min(0).optional(),
          warehouseLocation: z.string().trim().max(80).optional(),
        })
      )
      .min(1)
      .max(500),
  }),
});
