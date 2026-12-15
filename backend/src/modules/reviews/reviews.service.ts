import type { Prisma, ReviewStatus } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { reviewsRepository } from "./reviews.repository";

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
    const [items, total] = await reviewsRepository.findMany(where, skip, limit);
    return {
      items,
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
};
