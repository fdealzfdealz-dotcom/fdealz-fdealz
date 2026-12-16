import type { Prisma, PrismaClient } from "@prisma/client";

type Db = Prisma.TransactionClient | PrismaClient;

const same = (a: Prisma.Decimal | null, b: Prisma.Decimal | null) =>
  a === null || b === null ? a === b : a.equals(b);

/**
 * Keeps a product's shown price and its styles' prices in step, so the
 * product card, the product page and the cart all show the same price:
 *
 * - One style: the style takes the product's Price and MRP (the admin edits
 *   the product's Price field; a lone "Standard" style is easy to forget).
 * - Several styles: the product's Price and MRP (shown on product cards) take
 *   the default style's, the one the product page opens with.
 *
 * Returns true when it changed anything.
 */
export async function syncProductPrices(db: Db, productId: string): Promise<boolean> {
  const product = await db.product.findUnique({
    where: { id: productId },
    select: {
      basePrice: true,
      compareAtPrice: true,
      variants: {
        where: { isActive: true },
        select: { id: true, price: true, compareAtPrice: true, isDefault: true },
        orderBy: { createdAt: "asc" },
      },
    },
  });
  if (!product || product.variants.length === 0) return false;

  if (product.variants.length === 1) {
    const [only] = product.variants;
    if (same(only.price, product.basePrice) && same(only.compareAtPrice, product.compareAtPrice)) {
      return false;
    }
    await db.productVariant.update({
      where: { id: only.id },
      data: { price: product.basePrice, compareAtPrice: product.compareAtPrice },
    });
    return true;
  }

  const shown = product.variants.find((v) => v.isDefault) ?? product.variants[0];
  const mrp = shown.compareAtPrice ?? product.compareAtPrice;
  if (same(shown.price, product.basePrice) && same(mrp, product.compareAtPrice)) {
    return false;
  }
  await db.product.update({
    where: { id: productId },
    data: { basePrice: shown.price, compareAtPrice: mrp },
  });
  return true;
}

/** Runs syncProductPrices on every product; returns how many it changed. */
export async function syncAllProductPrices(db: PrismaClient): Promise<number> {
  const products = await db.product.findMany({ select: { id: true } });
  let changed = 0;
  for (const { id } of products) {
    if (await syncProductPrices(db, id)) changed++;
  }
  return changed;
}
