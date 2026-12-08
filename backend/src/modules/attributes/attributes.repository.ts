import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

const attributeInclude = {
  categories: {
    include: {
      category: {
        select: { id: true, name: true, slug: true },
      },
    },
  },
  options: {
    orderBy: { sortOrder: "asc" as const },
  },
};

export const attributeRepository = {
  findMany(
    where: Prisma.CategoryAttributeWhereInput,
    skip: number,
    take: number,
    db: DbClient = prisma
  ) {
    return db.categoryAttribute.findMany({
      where,
      skip,
      take,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: attributeInclude,
    });
  },

  count(
    where: Prisma.CategoryAttributeWhereInput,
    db: DbClient = prisma
  ): Promise<number> {
    return db.categoryAttribute.count({ where });
  },

  findById(id: string, db: DbClient = prisma) {
    return db.categoryAttribute.findUnique({
      where: { id },
      include: attributeInclude,
    });
  },

  findByCode(code: string, db: DbClient = prisma) {
    return db.categoryAttribute.findUnique({
      where: { code },
      include: attributeInclude,
    });
  },

  findByCategoryIds(
    categoryIds: string[],
    onlyFilterable = false,
    db: DbClient = prisma
  ) {
    return db.categoryAttribute.findMany({
      where: {
        ...(onlyFilterable ? { isFilterable: true } : {}),
        categories: {
          some: {
            categoryId: { in: categoryIds },
          },
        },
      },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: attributeInclude,
    });
  },

  create(
    data: Prisma.CategoryAttributeCreateInput,
    db: DbClient = prisma
  ) {
    return db.categoryAttribute.create({
      data,
      include: attributeInclude,
    });
  },

  update(
    id: string,
    data: Prisma.CategoryAttributeUpdateInput,
    db: DbClient = prisma
  ) {
    return db.categoryAttribute.update({
      where: { id },
      data,
      include: attributeInclude,
    });
  },

  delete(id: string, db: DbClient = prisma) {
    return db.categoryAttribute.delete({ where: { id } });
  },
};
