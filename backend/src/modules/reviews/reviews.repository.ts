import { randomUUID } from "crypto";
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

  findLatestApproved(take = 6, db: DbClient = prisma) {
    return db.review.findMany({
      where: {
        status: "APPROVED",
        product: { status: "ACTIVE" },
      },
      orderBy: { createdAt: "desc" },
      take,
      select: {
        id: true,
        rating: true,
        title: true,
        comment: true,
        isVerifiedPurchase: true,
        createdAt: true,
        user: { select: { firstName: true, lastName: true } },
        product: { select: { name: true, slug: true } },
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

  async createAdminReview(
    data: {
      productId: string;
      userId?: string;
      reviewerName?: string;
      rating: number;
      title?: string;
      comment?: string;
      isVerifiedPurchase?: boolean;
      status?: ReviewStatus;
    },
    db: DbClient = prisma
  ) {
    let resolvedUserId = data.userId;
    if (!resolvedUserId) {
      const parts = (data.reviewerName?.trim() || "Verified Customer").split(/\s+/);
      const firstName = parts[0] || "Verified";
      const lastName = parts.slice(1).join(" ") || null;
      const reviewer = await db.user.create({
        data: {
          email: `review+${randomUUID()}@fdealz.local`,
          passwordHash: "admin-seeded-review",
          firstName,
          lastName,
          isActive: false,
          emailVerified: true,
        },
        select: { id: true },
      });
      resolvedUserId = reviewer.id;
    }

    return db.review.upsert({
      where: {
        productId_userId: {
          productId: data.productId,
          userId: resolvedUserId,
        },
      },
      update: {
        rating: data.rating,
        title: data.title ?? null,
        comment: data.comment ?? null,
        isVerifiedPurchase: data.isVerifiedPurchase ?? true,
        status: data.status ?? "APPROVED",
      },
      create: {
        productId: data.productId,
        userId: resolvedUserId,
        rating: data.rating,
        title: data.title ?? null,
        comment: data.comment ?? null,
        isVerifiedPurchase: data.isVerifiedPurchase ?? true,
        status: data.status ?? "APPROVED",
      },
      include: {
        user: { select: { id: true, firstName: true, lastName: true } },
        product: { select: { id: true, name: true, slug: true } },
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
