import type { Brand, Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

export const brandRepository = {
  findMany(
    where: Prisma.BrandWhereInput,
    skip: number,
    take: number,
    db: DbClient = prisma
  ): Promise<Brand[]> {
    return db.brand.findMany({
      where,
      skip,
      take,
      orderBy: [{ name: "asc" }],
    });
  },

  count(where: Prisma.BrandWhereInput, db: DbClient = prisma): Promise<number> {
    return db.brand.count({ where });
  },

  findById(id: string, db: DbClient = prisma): Promise<Brand | null> {
    return db.brand.findUnique({ where: { id } });
  },

  findBySlug(slug: string, db: DbClient = prisma): Promise<Brand | null> {
    return db.brand.findUnique({ where: { slug } });
  },

  findByName(name: string, db: DbClient = prisma): Promise<Brand | null> {
    return db.brand.findUnique({ where: { name } });
  },

  countProducts(brandId: string, db: DbClient = prisma): Promise<number> {
    return db.product.count({ where: { brandId } });
  },

  create(
    data: Prisma.BrandUncheckedCreateInput,
    db: DbClient = prisma
  ): Promise<Brand> {
    return db.brand.create({ data });
  },

  update(
    id: string,
    data: Prisma.BrandUncheckedUpdateInput,
    db: DbClient = prisma
  ): Promise<Brand> {
    return db.brand.update({ where: { id }, data });
  },

  delete(id: string, db: DbClient = prisma): Promise<Brand> {
    return db.brand.delete({ where: { id } });
  },
};
