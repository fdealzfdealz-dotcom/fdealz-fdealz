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

  async listLatestPublic(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const rawLimit = Number(req.query.limit ?? 6);
      const reviews = await reviewsService.listLatestPublic(
        Number.isFinite(rawLimit) ? rawLimit : 6
      );
      sendSuccess(res, reviews, "Latest reviews fetched");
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

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await reviewsService.remove(String(req.params.id));
      sendSuccess(res, null, "Review deleted");
    } catch (error) {
      next(error);
    }
  },

  async removeOwn(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      await reviewsService.remove(String(req.params.id), req.user!.id);
      sendSuccess(res, null, "Review deleted");
    } catch (error) {
      next(error);
    }
  },

  async createAdmin(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const review = await reviewsService.createAdminReview(req.body);
      sendSuccess(res, review, "Review added successfully", 201);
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

  async reply(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await reviewsService.replyToReview(
        String(req.params.id),
        String(req.body.reply ?? "")
      );
      sendSuccess(res, result, "Reply saved");
    } catch (error) {
      next(error);
    }
  },

  async analytics(
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const data = await reviewsService.getProductAnalytics();
      sendSuccess(res, data, "Product rating analytics fetched");
    } catch (error) {
      next(error);
    }
  },
};
