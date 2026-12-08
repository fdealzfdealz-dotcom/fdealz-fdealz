import type { OrderStatus, PaymentStatus } from "@prisma/client";
import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import { orderService } from "./orders.service";

export const orderController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await orderService.listAdmin(
        req.query as {
          page?: number;
          limit?: number;
          search?: string;
          status?: OrderStatus;
          paymentStatus?: PaymentStatus;
        }
      );
      sendSuccess(res, result, "Orders fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const order = await orderService.getById(String(req.params.id));
      sendSuccess(res, order, "Order details fetched");
    } catch (error) {
      next(error);
    }
  },

  async updateStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const order = await orderService.updateStatus(
        String(req.params.id),
        req.body.status,
        req.body.comment,
        req.user?.id
      );
      sendSuccess(res, order, "Order status updated");
    } catch (error) {
      next(error);
    }
  },

  async cancel(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const order = await orderService.cancelOrder(
        String(req.params.id),
        req.body.reason,
        req.user?.id
      );
      sendSuccess(res, order, "Order cancelled and stock restored");
    } catch (error) {
      next(error);
    }
  },

  async addFulfillment(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const shipment = await orderService.addFulfillment(
        String(req.params.id),
        req.body,
        req.user?.id
      );
      sendSuccess(res, shipment, "Fulfillment shipment recorded", 201);
    } catch (error) {
      next(error);
    }
  },

  async getInvoice(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const invoice = await orderService.generateInvoice(String(req.params.id));
      sendSuccess(res, invoice, "Invoice generated");
    } catch (error) {
      next(error);
    }
  },
};
