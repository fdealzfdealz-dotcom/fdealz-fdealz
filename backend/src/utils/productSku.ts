import type { Prisma, PrismaClient } from "@prisma/client";
import { AppError } from "./AppError";
import { formatSequenceNumber, nextSequenceNumber } from "./sequence";

type Db = Prisma.TransactionClient | PrismaClient;

/** Who already uses a SKU: a product's own SKU or one of its styles (variants). */
export interface SkuOwner {
  productId: string;
  productName: string;
  kind: "product" | "style";
}

/**
 * Finds the product that already uses this SKU, as its own SKU or as a style
 * SKU, leaving out the given product. SKUs are compared without case (the
 * MySQL collation does the same), so "fdz-001" and "FDZ-001" are the same SKU.
 */
export async function findSkuOwner(
  db: Db,
  sku: string,
  excludeProductId?: string
): Promise<SkuOwner | null> {
  const value = sku.trim();
  if (!value) return null;
  const notOwn = excludeProductId ? { not: excludeProductId } : undefined;

  const product = await db.product.findFirst({
    where: { sku: value, ...(notOwn && { id: notOwn }) },
    select: { id: true, name: true },
  });
  if (product) return { productId: product.id, productName: product.name, kind: "product" };

  const variant = await db.productVariant.findFirst({
    where: { sku: value, ...(notOwn && { productId: notOwn }) },
    select: { product: { select: { id: true, name: true } } },
  });
  if (variant) {
    return { productId: variant.product.id, productName: variant.product.name, kind: "style" };
  }
  return null;
}

function shortName(name: string): string {
  return name.length > 60 ? `${name.slice(0, 57)}...` : name;
}

/**
 * Throws a clear 409 when a SKU is used twice in the same request, or is
 * already used by another product (as its SKU or as a style SKU).
 */
export async function assertSkusAvailable(
  db: Db,
  skus: { productSku?: string; variantSkus?: Array<string | undefined> },
  excludeProductId?: string
): Promise<void> {
  const all = [
    ...(skus.productSku?.trim() ? [{ sku: skus.productSku.trim(), field: "sku" }] : []),
    ...(skus.variantSkus ?? [])
      .map((s) => s?.trim() ?? "")
      .filter(Boolean)
      .map((sku) => ({ sku, field: "variants.sku" })),
  ];

  const seen = new Set<string>();
  for (const { sku, field } of all) {
    const key = sku.toUpperCase();
    if (seen.has(key)) {
      throw new AppError(`SKU "${sku}" is used twice in this product. Each style needs its own SKU.`, 409, [
        { field, message: `SKU "${sku}" is used twice`, code: "DUPLICATE_SKU" },
      ]);
    }
    seen.add(key);
  }

  for (const { sku, field } of all) {
    const owner = await findSkuOwner(db, sku, excludeProductId);
    if (owner) {
      const where = owner.kind === "product" ? "product" : "a style of the product";
      throw new AppError(
        `SKU "${sku}" already exists: it is used by ${where} "${shortName(owner.productName)}".`,
        409,
        [{ field, message: `SKU "${sku}" already exists`, code: "DUPLICATE_SKU" }]
      );
    }
  }
}

/**
 * The next FDZ number that no product or style uses yet. Numbers already
 * taken (for example typed by hand or brought in by a bulk import) are
 * skipped, so a new product never fails with "already in use".
 * Must run inside a transaction, like nextSequenceNumber.
 */
export async function nextFreeProductSku(tx: Prisma.TransactionClient): Promise<string> {
  for (let tries = 0; tries < 1000; tries++) {
    const sku = await nextSequenceNumber("product", tx);
    if (!(await findSkuOwner(tx, sku))) return sku;
  }
  throw new AppError("Could not find a free product SKU.", 500);
}

/** Preview of the SKU the next new product will get, without taking it. */
export async function previewNextFreeProductSku(db: Db): Promise<string> {
  const counter = await db.numberSequence.findUnique({ where: { name: "product" } });
  let value = (counter?.value ?? 0) + 1;
  for (let tries = 0; tries < 1000; tries++, value++) {
    const sku = formatSequenceNumber("product", value);
    if (!(await findSkuOwner(db, sku))) return sku;
  }
  return formatSequenceNumber("product", value);
}
