import type { Category, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

export const categoryRepository = {
  findMany(
    where: Prisma.CategoryWhereInput,
    skip: number,
    take: number,
    db: DbClient = prisma
  ): Promise<Category[]> {
    return db.category.findMany({
      where,
      skip,
      take,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
  },

  count(where: Prisma.CategoryWhereInput, db: DbClient = prisma): Promise<number> {
    return db.category.count({ where });
  },

  findAllOrdered(
    where: Prisma.CategoryWhereInput = {},
    db: DbClient = prisma
  ): Promise<Category[]> {
    return db.category.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
  },

  findById(id: string, db: DbClient = prisma): Promise<Category | null> {
    return db.category.findUnique({ where: { id } });
  },

  findBySlug(slug: string, db: DbClient = prisma): Promise<Category | null> {
    return db.category.findUnique({ where: { slug } });
  },

  findParentLink(
    id: string,
    db: DbClient = prisma
  ): Promise<{ id: string; parentId: string | null } | null> {
    return db.category.findUnique({
      where: { id },
      select: { id: true, parentId: true },
    });
  },

  findChildren(
    parentId: string,
    onlyActive = true,
    db: DbClient = prisma
  ): Promise<Category[]> {
    return db.category.findMany({
      where: {
        parentId,
        ...(onlyActive ? { isActive: true } : {}),
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    });
  },

  countChildren(parentId: string, db: DbClient = prisma): Promise<number> {
    return db.category.count({ where: { parentId } });
  },

  countProducts(categoryId: string, db: DbClient = prisma): Promise<number> {
    return db.productCategory.count({ where: { categoryId } });
  },

  /** Which active product sits in which category, for the tree's product counts. */
  /** Every product link, with the product's status. */
  findAllProductLinks(db: DbClient = prisma) {
    return db.productCategory.findMany({
      select: { productId: true, categoryId: true, product: { select: { status: true } } },
    });
  },

  findActiveProductLinks(db: DbClient = prisma) {
    return db.productCategory.findMany({
      where: { product: { status: "ACTIVE" } },
      select: { productId: true, categoryId: true },
    });
  },

  findProductsByCategoryIds(
    categoryIds: string[],
    searchWhere: Prisma.ProductWhereInput | undefined,
    skip: number,
    take: number,
    db: DbClient = prisma
  ) {
    const where: Prisma.ProductWhereInput = {
      status: "ACTIVE",
      categories: {
        some: {
          categoryId: { in: categoryIds },
        },
      },
      ...(searchWhere ?? {}),
    };

    return Promise.all([
      db.product.findMany({
        where,
        skip,
        take,
        orderBy: [{ isFeatured: "desc" }, { createdAt: "desc" }],
        include: {
          brand: true,
          images: { orderBy: { sortOrder: "asc" } },
          variants: { where: { isActive: true }, orderBy: { isDefault: "desc" } },
        },
      }),
      db.product.count({ where }),
    ]);
  },

  create(
    data: Prisma.CategoryUncheckedCreateInput,
    db: DbClient = prisma
  ): Promise<Category> {
    return db.category.create({ data });
  },

  update(
    id: string,
    data: Prisma.CategoryUncheckedUpdateInput,
    db: DbClient = prisma
  ): Promise<Category> {
    return db.category.update({ where: { id }, data });
  },

  delete(id: string, db: DbClient = prisma): Promise<Category> {
    return db.category.delete({ where: { id } });
  },
};
