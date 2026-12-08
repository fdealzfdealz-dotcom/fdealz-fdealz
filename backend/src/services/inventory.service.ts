import { InventoryMovementType } from "@prisma/client";
import { AppError } from "../utils/AppError";
import { withTransaction } from "../utils/transaction";

export interface RecordInventoryMovementInput {
  variantId: string;
  type: InventoryMovementType;
  quantityDelta: number;
  referenceType?: string;
  referenceId?: string;
  notes?: string;
  createdById?: string;
}

/**
 * Atomically updates inventory stock and records an immutable movement entry.
 */
export async function recordInventoryMovement(
  input: RecordInventoryMovementInput
) {
  return withTransaction(async (tx) => {
    const inventory = await tx.inventory.findUnique({
      where: { variantId: input.variantId },
    });

    if (!inventory) {
      throw new AppError(
        `Inventory record not found for variant "${input.variantId}".`,
        404
      );
    }

    const nextOnHand = inventory.quantityOnHand + input.quantityDelta;
    if (nextOnHand < 0) {
      throw new AppError("Insufficient stock on hand for this movement.", 400);
    }

    const updatedInventory = await tx.inventory.update({
      where: { id: inventory.id },
      data: { quantityOnHand: nextOnHand },
    });

    const movement = await tx.inventoryMovement.create({
      data: {
        inventoryId: inventory.id,
        type: input.type,
        quantityDelta: input.quantityDelta,
        referenceType: input.referenceType,
        referenceId: input.referenceId,
        notes: input.notes,
        createdById: input.createdById,
      },
    });

    return { inventory: updatedInventory, movement };
  });
}
