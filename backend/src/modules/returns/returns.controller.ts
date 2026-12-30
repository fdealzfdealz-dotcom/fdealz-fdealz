import type { ReturnStatus } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { uploadImageBufferToCloudinary } from "../../config/cloudinary";
import { sendSuccess } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import { returnsService } from "./returns.service";

export const returnsController = {
  async listAdmin(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await returnsService.listAdmin(
        req.query as { page?: number; limit?: number; status?: ReturnStatus }
      );
      sendSuccess(res, result, "Return requests fetched");
    } catch (error) {
      next(error);
    }
  },

  async requestReturn(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const ret = await returnsService.requestReturn(req.user!.id, req.body);
      sendSuccess(res, ret, "Return request submitted", 201);
    } catch (error) {
      next(error);
    }
  },

  async cancelOwn(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const ret = await returnsService.cancelByCustomer(
        String(req.params.id),
        req.user!.id
      );
      sendSuccess(res, ret, "Return request cancelled");
    } catch (error) {
      next(error);
    }
  },

  async uploadImage(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.file) {
        throw new AppError("Image file is required.", 400);
      }
      const uploaded = await uploadImageBufferToCloudinary(
        req.file.buffer,
        "electrical-ecommerce/returns"
      );
      sendSuccess(res, uploaded, "Return image uploaded", 201);
    } catch (error) {
      next(error);
    }
  },

  async approve(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ret = await returnsService.approve(
        String(req.params.id),
        req.body.adminNotes
      );
      sendSuccess(res, ret, "Return request approved");
    } catch (error) {
      next(error);
    }
  },

  async reject(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ret = await returnsService.reject(
        String(req.params.id),
        req.body.adminNotes
      );
      sendSuccess(res, ret, "Return request rejected");
    } catch (error) {
      next(error);
    }
  },

  async schedulePickup(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const ret = await returnsService.schedulePickup(
        String(req.params.id),
        req.body
      );
      sendSuccess(res, ret, "Return pickup scheduled");
    } catch (error) {
      next(error);
    }
  },

  async inspect(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const ret = await returnsService.recordInspection(
        String(req.params.id),
        req.body,
        req.user?.id
      );
      sendSuccess(res, ret, "Return inspection recorded");
    } catch (error) {
      next(error);
    }
  },

  async selectExchange(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const exchange = await returnsService.selectExchangeProduct(
        String(req.params.id),
        req.body
      );
      sendSuccess(res, exchange, "Exchange product selected");
    } catch (error) {
      next(error);
    }
  },

  async refund(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const refund = await returnsService.initiateRefundForReturn(
        String(req.params.id),
        req.body
      );
      sendSuccess(res, refund, "Return refund initiated", 201);
    } catch (error) {
      next(error);
    }
  },

  async getSettings(
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const returnWindowDays = await returnsService.getReturnWindowDays();
      sendSuccess(res, { returnWindowDays }, "Return window settings fetched");
    } catch (error) {
      next(error);
    }
  },

  async updateSettings(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const setting = await returnsService.updateReturnWindowDays(
        req.body.returnWindowDays,
        req.user?.id
      );
      sendSuccess(res, setting, "Return window settings updated");
    } catch (error) {
      next(error);
    }
  },
};
