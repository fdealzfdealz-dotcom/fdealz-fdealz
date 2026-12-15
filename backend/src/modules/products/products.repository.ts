import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

export const productDetailInclude = {
  brand: true,
  categories: {
    orderBy: [{ isPrimary: "desc" as const }, { sortOrder: "asc" as const }],
    include: {
      category: {
        select: { id: true, name: true, slug: true },
      },
    },
  },
  images: { orderBy: { sortOrder: "asc" as const } },
  videos: { orderBy: { sortOrder: "asc" as const } },
  variants: {
    orderBy: [{ isDefault: "desc" as const }, { createdAt: "asc" as const }],
    include: { inventory: true },
  },
  attributeValues: {
    include: {
      attribute: true,
      option: true,
    },
  },
  specifications: { orderBy: { sortOrder: "asc" as const } },
  warranty: true,
  documents: { orderBy: { sortOrder: "asc" as const } },
  relatedProducts: {
    orderBy: { sortOrder: "asc" as const },
    include: {
      relatedProduct: {
        select: {
          id: true,
          name: true,
          slug: true,
          sku: true,
          basePrice: true,
          compareAtPrice: true,
          status: true,
          images: { orderBy: { sortOrder: "asc" as const }, take: 1 },
        },
      },
    },
  },
};

export const productRepository = {
  findMany(
    where: Prisma.ProductWhereInput,
    skip: number,
    take: number,
    orderBy: Prisma.ProductOrderByWithRelationInput[] = [
      { isFeatured: "desc" },
      { createdAt: "desc" },
    ],
    db: DbClient = prisma
  ) {
    return db.product.findMany({
      where,
      skip,
      take,
      orderBy,
      include: productDetailInclude,
    });
  },

  count(where: Prisma.ProductWhereInput, db: DbClient = prisma): Promise<number> {
    return db.product.count({ where });
  },

  findById(id: string, db: DbClient = prisma) {
    return db.product.findUnique({
      where: { id },
      include: productDetailInclude,
    });
  },

  findByIds(ids: string[], db: DbClient = prisma) {
    return db.product.findMany({
      where: {
        id: { in: ids },
        status: "ACTIVE",
      },
      include: productDetailInclude,
    });
  },

  findBySlug(slug: string, db: DbClient = prisma) {
    return db.product.findUnique({
      where: { slug },
      include: productDetailInclude,
    });
  },

  /** SKUs in use, plus those on past orders whose product was deleted. */
  async findAllSkus(db: DbClient = prisma): Promise<string[]> {
    const [products, variants, ordered] = await Promise.all([
      db.product.findMany({ select: { sku: true } }),
      db.productVariant.findMany({ select: { sku: true } }),
      db.orderItem.findMany({ select: { sku: true }, distinct: ["sku"] }),
    ]);
    return [...products, ...variants, ...ordered].map((row) => row.sku);
  },

  findBySku(sku: string, db: DbClient = prisma) {
    return db.product.findUnique({ where: { sku } });
  },

  async findRelated(
    productId: string,
    categoryIds: string[],
    brandId: string | null,
    take = 6,
    db: DbClient = prisma
  ) {
    const manualRows = await db.productRelated.findMany({
      where: {
        productId,
        relatedProduct: { status: "ACTIVE" },
      },
      orderBy: { sortOrder: "asc" },
      take,
      include: {
        relatedProduct: {
          include: {
            brand: true,
            images: { orderBy: { sortOrder: "asc" } },
            variants: { where: { isActive: true }, take: 1 },
          },
        },
      },
    });
    const manualProducts = manualRows.map((row) => row.relatedProduct);
    if (manualProducts.length >= take) {
      return manualProducts.slice(0, take);
    }

    const excludeIds = [productId, ...manualProducts.map((p) => p.id)];
    const autoProducts = await db.product.findMany({
      where: {
        id: { notIn: excludeIds },
        status: "ACTIVE",
        OR: [
          ...(categoryIds.length > 0
            ? [{ categories: { some: { categoryId: { in: categoryIds } } } }]
            : []),
          ...(brandId ? [{ brandId }] : []),
        ],
      },
      take: take - manualProducts.length,
      orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
      include: {
        brand: true,
        images: { orderBy: { sortOrder: "asc" } },
        variants: { where: { isActive: true }, take: 1 },
      },
    });
    return [...manualProducts, ...autoProducts];
  },

  create(data: Prisma.ProductCreateInput, db: DbClient = prisma) {
    return db.product.create({
      data,
      include: productDetailInclude,
    });
  },

  update(id: string, data: Prisma.ProductUpdateInput, db: DbClient = prisma) {
    return db.product.update({
      where: { id },
      data,
      include: productDetailInclude,
    });
  },

  delete(id: string, db: DbClient = prisma) {
    return db.product.delete({ where: { id } });
  },

  findImageById(imageId: string, productId: string, db: DbClient = prisma) {
    return db.productImage.findFirst({
      where: { id: imageId, productId },
    });
  },

  updateImageOrder(imageId: string, sortOrder: number, db: DbClient = prisma) {
    return db.productImage.update({
      where: { id: imageId },
      data: { sortOrder },
    });
  },

  deleteImage(imageId: string, db: DbClient = prisma) {
    return db.productImage.delete({ where: { id: imageId } });
  },
};
