import type { Prisma, ReviewStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";

type DbClient = Prisma.TransactionClient | typeof prisma;

export const reviewsRepository = {
  findMany(
    where: Prisma.ReviewWhereInput,
    skip: number,
    take: number,
    db: DbClient = prisma
  ) {
    return Promise.all([
      db.review.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { id: true, firstName: true, lastName: true } },
          product: { select: { id: true, name: true, slug: true } },
        },
      }),
      db.review.count({ where }),
    ]);
  },

  findApprovedByProductSlug(slug: string, db: DbClient = prisma) {
    return db.review.findMany({
      where: {
        status: "APPROVED",
        product: { slug },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        rating: true,
        title: true,
        comment: true,
        images: true,
        isVerifiedPurchase: true,
        createdAt: true,
        user: { select: { firstName: true } },
      },
    });
  },

  findById(id: string, db: DbClient = prisma) {
    return db.review.findUnique({ where: { id } });
  },

  findDeliveredOrderForProduct(
    userId: string,
    productId: string,
    db: DbClient = prisma
  ) {
    return db.order.findFirst({
      where: {
        userId,
        status: "DELIVERED",
        items: { some: { productId } },
      },
      select: { id: true },
    });
  },

  upsertCustomerReview(
    userId: string,
    productId: string,
    data: {
      orderId?: string;
      rating: number;
      title?: string;
      comment?: string;
      images?: Prisma.InputJsonValue;
      isVerifiedPurchase: boolean;
    },
    db: DbClient = prisma
  ) {
    return db.review.upsert({
      where: { productId_userId: { productId, userId } },
      update: {
        rating: data.rating,
        title: data.title,
        comment: data.comment,
        ...(data.images !== undefined && { images: data.images }),
        isVerifiedPurchase: data.isVerifiedPurchase,
        status: "PENDING",
      },
      create: {
        userId,
        productId,
        orderId: data.orderId,
        rating: data.rating,
        title: data.title,
        comment: data.comment,
        images: data.images,
        isVerifiedPurchase: data.isVerifiedPurchase,
        status: "PENDING",
      },
    });
  },

  delete(id: string, db: DbClient = prisma) {
    return db.review.delete({ where: { id } });
  },

  moderate(
    id: string,
    status: ReviewStatus,
    moderationNotes?: string,
    db: DbClient = prisma
  ) {
    return db.review.update({
      where: { id },
      data: { status, moderationNotes },
    });
  },
};
