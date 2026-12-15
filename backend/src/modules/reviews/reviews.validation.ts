import { ReviewStatus } from "@prisma/client";
import { z } from "zod";

export const createCustomerReviewSchema = z.object({
  body: z.object({
    productId: z.string().uuid("Invalid product ID"),
    rating: z.coerce.number().int().min(1).max(5),
    title: z.string().trim().max(160).optional(),
    comment: z.string().trim().max(2000).optional(),
    images: z.array(z.string().url()).max(5).optional(),
  }),
});

export const createAdminReviewSchema = z.object({
  body: z.object({
    productId: z.string().uuid("Invalid product ID"),
    userId: z.string().uuid("Invalid user ID").optional(),
    reviewerName: z.string().trim().min(1).max(120).optional(),
    rating: z.coerce.number().int().min(1).max(5),
    title: z.string().trim().max(160).optional(),
    comment: z.string().trim().max(2000).optional(),
    isVerifiedPurchase: z.boolean().optional(),
    status: z.nativeEnum(ReviewStatus).optional(),
  }),
});

export const listAdminReviewsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    status: z.nativeEnum(ReviewStatus).optional(),
  }),
});

export const reviewIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid review ID"),
  }),
});

export const moderateReviewSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid review ID"),
  }),
  body: z.object({
    status: z.enum([ReviewStatus.APPROVED, ReviewStatus.REJECTED]),
    moderationNotes: z.string().trim().max(500).optional(),
  }),
});
