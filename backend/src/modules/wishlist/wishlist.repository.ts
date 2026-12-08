import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

const wishlistInclude = {
  items: {
    orderBy: { createdAt: "desc" as const },
    include: {
      product: {
        include: {
          brand: true,
          images: { where: { isPrimary: true }, take: 1 },
          variants: { where: { isActive: true }, take: 1 },
        },
      },
      variant: { include: { inventory: true } },
    },
  },
} as const;

export const wishlistRepository = {
  findDefaultByUserId(userId: string, db: DbClient = prisma) {
    return db.wishlist.findFirst({
      where: { userId, isDefault: true },
      include: wishlistInclude,
    });
  },

  createDefault(userId: string, db: DbClient = prisma) {
    return db.wishlist.create({
      data: { userId, name: "Default Wishlist", isDefault: true },
      include: wishlistInclude,
    });
  },

  findItemById(itemId: string, db: DbClient = prisma) {
    return db.wishlistItem.findUnique({
      where: { id: itemId },
      include: {
        wishlist: true,
        product: {
          include: {
            variants: { where: { isActive: true }, orderBy: { isDefault: "desc" }, take: 1 },
          },
        },
        variant: true,
      },
    });
  },

  findExistingItem(
    wishlistId: string,
    productId: string,
    variantId: string | null,
    db: DbClient = prisma
  ) {
    return db.wishlistItem.findFirst({
      where: { wishlistId, productId, variantId },
    });
  },

  addItem(
    wishlistId: string,
    productId: string,
    variantId: string | null,
    db: DbClient = prisma
  ) {
    return db.wishlistItem.create({
      data: { wishlistId, productId, variantId },
    });
  },

  deleteItem(itemId: string, db: DbClient = prisma) {
    return db.wishlistItem.delete({ where: { id: itemId } });
  },
};
