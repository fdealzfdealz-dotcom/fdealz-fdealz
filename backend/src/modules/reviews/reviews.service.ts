import type { Prisma, ReviewStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { reviewsRepository } from "./reviews.repository";

async function getReplyMap(): Promise<Record<string, { reply: string; repliedAt: string }>> {
  const row = await prisma.storeSetting.findUnique({
    where: { key: "review_replies" },
  });
  if (!row) return {};
  const val = row.value as unknown;
  if (typeof val === "string") {
    try {
      return JSON.parse(val);
    } catch {
      return {};
    }
  }
  return (val && typeof val === "object" ? val : {}) as Record<
    string,
    { reply: string; repliedAt: string }
  >;
}

export const reviewsService = {
  async listAdmin(query: {
    page?: number;
    limit?: number;
    status?: ReviewStatus;
  }) {
    const { page, limit, skip } = parsePagination(query);
    const where: Prisma.ReviewWhereInput = query.status
      ? { status: query.status }
      : {};
    const [[items, total], replyMap] = await Promise.all([
      reviewsRepository.findMany(where, skip, limit),
      getReplyMap(),
    ]);
    return {
      items: items.map((r) => ({
        ...r,
        adminReply: replyMap[r.id]?.reply ?? null,
        repliedAt: replyMap[r.id]?.repliedAt ?? null,
      })),
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  listPublicByProductSlug(slug: string) {
    return reviewsRepository.findApprovedByProductSlug(slug);
  },

  listLatestPublic(limit = 6) {
    const safeLimit = Math.min(Math.max(limit, 1), 12);
    return reviewsRepository.findLatestApproved(safeLimit);
  },

  async submitCustomerReview(
    userId: string,
    dto: {
      productId: string;
      rating: number;
      title?: string;
      comment?: string;
      images?: string[];
    }
  ) {
    const deliveredOrder = await reviewsRepository.findDeliveredOrderForProduct(
      userId,
      dto.productId
    );

    return reviewsRepository.upsertCustomerReview(userId, dto.productId, {
      orderId: deliveredOrder?.id,
      rating: dto.rating,
      title: dto.title,
      comment: dto.comment,
      images: dto.images as unknown as Prisma.InputJsonValue | undefined,
      isVerifiedPurchase: Boolean(deliveredOrder),
    });
  },

  /** Pass `userId` when a customer deletes their own review. */
  async remove(id: string, userId?: string) {
    const existing = await reviewsRepository.findById(id);
    if (!existing || (userId && existing.userId !== userId)) {
      throw new AppError("Review not found.", 404);
    }
    await reviewsRepository.delete(id);
  },

  async createAdminReview(dto: {
    productId: string;
    userId?: string;
    reviewerName?: string;
    rating: number;
    title?: string;
    comment?: string;
    isVerifiedPurchase?: boolean;
    status?: ReviewStatus;
  }) {
    const product = await prisma.product.findUnique({
      where: { id: dto.productId },
      select: { id: true },
    });
    if (!product) {
      throw new AppError("Product not found.", 404);
    }
    return reviewsRepository.createAdminReview(dto);
  },

  async moderate(
    id: string,
    status: ReviewStatus,
    moderationNotes?: string
  ) {
    const existing = await reviewsRepository.findById(id);
    if (!existing) {
      throw new AppError("Review not found.", 404);
    }
    return reviewsRepository.moderate(id, status, moderationNotes);
  },

  async replyToReview(id: string, reply: string) {
    const existing = await reviewsRepository.findById(id);
    if (!existing) {
      throw new AppError("Review not found.", 404);
    }
    const map = await getReplyMap();
    map[id] = {
      reply: reply.trim(),
      repliedAt: new Date().toISOString(),
    };
    await prisma.storeSetting.upsert({
      where: { key: "review_replies" },
      create: {
        key: "review_replies",
        value: JSON.stringify(map),
        group: "catalog",
      },
      update: { value: JSON.stringify(map) },
    });
    return map[id];
  },

  async getProductAnalytics() {
    const reviews = await prisma.review.findMany({
      include: {
        product: { select: { id: true, name: true, slug: true, sku: true } },
      },
    });

    const map = new Map<
      string,
      {
        productId: string;
        productName: string;
        productSlug: string;
        sku: string;
        totalReviews: number;
        approvedCount: number;
        pendingCount: number;
        rejectedCount: number;
        verifiedCount: number;
        ratingSum: number;
        stars: Record<number, number>;
      }
    >();

    for (const r of reviews) {
      const curr = map.get(r.productId) ?? {
        productId: r.productId,
        productName: r.product.name,
        productSlug: r.product.slug,
        sku: r.product.sku,
        totalReviews: 0,
        approvedCount: 0,
        pendingCount: 0,
        rejectedCount: 0,
        verifiedCount: 0,
        ratingSum: 0,
        stars: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      };
      curr.totalReviews += 1;
      curr.ratingSum += r.rating;
      curr.stars[r.rating] = (curr.stars[r.rating] ?? 0) + 1;
      if (r.status === "APPROVED") curr.approvedCount += 1;
      if (r.status === "PENDING") curr.pendingCount += 1;
      if (r.status === "REJECTED") curr.rejectedCount += 1;
      if (r.isVerifiedPurchase) curr.verifiedCount += 1;
      map.set(r.productId, curr);
    }

    return Array.from(map.values())
      .map((m) => ({
        ...m,
        averageRating:
          m.totalReviews > 0
            ? Number((m.ratingSum / m.totalReviews).toFixed(2))
            : 0,
      }))
      .sort((a, b) => b.totalReviews - a.totalReviews);
  },
};
