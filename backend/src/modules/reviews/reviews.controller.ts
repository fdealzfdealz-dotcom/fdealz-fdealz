import type { ReviewStatus } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import { reviewsService } from "./reviews.service";

export const reviewsController = {
  async listAdmin(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await reviewsService.listAdmin(
        req.query as { page?: number; limit?: number; status?: ReviewStatus }
      );
      sendSuccess(res, result, "Reviews fetched for moderation");
    } catch (error) {
      next(error);
    }
  },

  async listPublic(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const reviews = await reviewsService.listPublicByProductSlug(
        String(req.params.slug)
      );
      sendSuccess(res, reviews, "Product reviews fetched");
    } catch (error) {
      next(error);
    }
  },

  async submit(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const review = await reviewsService.submitCustomerReview(
        req.user!.id,
        req.body
      );
      sendSuccess(res, review, "Review submitted for moderation", 201);
    } catch (error) {
      next(error);
    }
  },

  async moderate(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const review = await reviewsService.moderate(
        String(req.params.id),
        req.body.status,
        req.body.moderationNotes
      );
      sendSuccess(res, review, "Review moderated");
    } catch (error) {
      next(error);
    }
  },
};
