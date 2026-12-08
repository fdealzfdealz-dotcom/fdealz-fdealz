import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import { customerService } from "./customer.service";

export const customerController = {
  async listAddresses(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const addresses = await customerService.listAddresses(req.user!.id);
      sendSuccess(res, addresses, "Addresses fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async createAddress(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const address = await customerService.createAddress(
        req.user!.id,
        req.body
      );
      sendSuccess(res, address, "Address created successfully", 201);
    } catch (error) {
      next(error);
    }
  },

  async updateAddress(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const address = await customerService.updateAddress(
        req.user!.id,
        String(req.params.id),
        req.body
      );
      sendSuccess(res, address, "Address updated successfully");
    } catch (error) {
      next(error);
    }
  },

  async deleteAddress(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const address = await customerService.deleteAddress(
        req.user!.id,
        String(req.params.id)
      );
      sendSuccess(res, address, "Address deleted successfully");
    } catch (error) {
      next(error);
    }
  },

  async listOrders(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await customerService.listOrders(
        req.user!.id,
        req.query as { page?: number; limit?: number }
      );
      sendSuccess(res, result, "Orders fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async getOrderById(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const order = await customerService.getOrderById(
        req.user!.id,
        String(req.params.id)
      );
      sendSuccess(res, order, "Order fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async listReturns(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const returns = await customerService.listReturns(req.user!.id);
      sendSuccess(res, returns, "Return requests fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async createReturn(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const ret = await customerService.createReturn(req.user!.id, req.body);
      sendSuccess(res, ret, "Return request submitted", 201);
    } catch (error) {
      next(error);
    }
  },

  async listReviews(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const reviews = await customerService.listReviews(req.user!.id);
      sendSuccess(res, reviews, "Reviews fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async createReview(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const review = await customerService.createOrUpdateReview(
        req.user!.id,
        req.body
      );
      sendSuccess(res, review, "Review submitted", 201);
    } catch (error) {
      next(error);
    }
  },
};
