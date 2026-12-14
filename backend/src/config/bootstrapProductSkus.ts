import type { Prisma } from "@prisma/client";
import { SEQUENCES, formatSequenceNumber } from "../utils/sequence";
import { prisma } from "./prisma";

const MARKER_KEY = "product_sku_serial_v1";

/** "FDZ-012" -> 12; anything else -> 0. */
export function serialSkuNumber(sku: string): number {
  const match = new RegExp(`^${SEQUENCES.product}-(\\d+)$`).exec(sku.trim());
  return match ? Number(match[1]) : 0;
}

/**
 * New SKUs for every product, oldest first: FDZ-001, FDZ-002... Each
 * product's variants get -V1, -V2..., the default variant first.
 */
export function planSerialSkus(
  products: Array<{
    id: string;
    variants: Array<{ id: string }>;
  }>
): Array<{ id: string; sku: string; variants: Array<{ id: string; sku: string }> }> {
  return products.map((p, i) => {
    const sku = formatSequenceNumber("product", i + 1);
    return {
      id: p.id,
      sku,
      variants: p.variants.map((v, j) => ({ id: v.id, sku: `${sku}-V${j + 1}` })),
    };
  });
}

async function renumberAll(tx: Prisma.TransactionClient): Promise<number> {
  const products = await tx.product.findMany({
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    select: {
      id: true,
      variants: {
        orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }, { id: "asc" }],
        select: { id: true },
      },
    },
  });
  const plan = planSerialSkus(products);

  // SKUs are unique: park every one on a temporary value first, so a new
  // SKU never clashes with an old one that has not been renamed yet.
  for (const p of plan) {
    await tx.product.update({ where: { id: p.id }, data: { sku: `TMP-${p.id}` } });
    for (const v of p.variants) {
      await tx.productVariant.update({ where: { id: v.id }, data: { sku: `TMP-${v.id}` } });
    }
  }
  for (const p of plan) {
    await tx.product.update({ where: { id: p.id }, data: { sku: p.sku } });
    for (const v of p.variants) {
      await tx.productVariant.update({ where: { id: v.id }, data: { sku: v.sku } });
    }
  }
  return plan.length;
}

/**
 * Puts product SKUs in one running series (FDZ-001, FDZ-002...).
 *
 * Existing products are renumbered once, oldest first; a marker setting stops
 * it running again. Past orders keep their own copy of the old SKU. On every
 * start the counter is also kept above the highest FDZ number in use, so a
 * product imported with its own FDZ SKU is never given out twice.
 */
export async function bootstrapProductSkus(): Promise<void> {
  const result = await prisma.$transaction(
    async (tx) => {
      // Lock the counter so a second server process waits here
      await tx.$executeRaw`UPDATE number_sequences SET value = value + 0 WHERE name = ${"product"}`;

      let renumbered = 0;
      const marker = await tx.storeSetting.findUnique({ where: { key: MARKER_KEY } });
      if (!marker) {
        renumbered = await renumberAll(tx);
        await tx.storeSetting.create({
          data: {
            key: MARKER_KEY,
            value: true,
            group: "system",
            description: "Product SKUs renumbered to FDZ-001...; do not renumber again",
          },
        });
      }

      const skus = await tx.product.findMany({ select: { sku: true } });
      const highest = skus.reduce((max, { sku }) => Math.max(max, serialSkuNumber(sku)), 0);
      // Upsert: bootstrapSequences() may create the same counter at the same time
      const counter = await tx.numberSequence.upsert({
        where: { name: "product" },
        update: {},
        create: { name: "product", value: highest },
      });
      if (counter.value < highest) {
        await tx.numberSequence.update({ where: { name: "product" }, data: { value: highest } });
      }
      return renumbered;
    },
    { maxWait: 20_000, timeout: 120_000 }
  );
  if (result > 0) {
    console.log(`[bootstrap] Product SKUs renumbered FDZ-001 to ${formatSequenceNumber("product", result)}`);
  }
}
