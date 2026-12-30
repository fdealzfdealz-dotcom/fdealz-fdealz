import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import { orderService, type AdminOrderListQuery } from "./orders.service";

export const orderController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await orderService.listAdmin(
        req.query as AdminOrderListQuery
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

  async updateNotes(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const order = await orderService.updateNotes(
        String(req.params.id),
        req.body.notes
      );
      sendSuccess(res, order, "Admin notes saved");
    } catch (error) {
      next(error);
    }
  },

  async notify(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await orderService.notifyCustomer(
        String(req.params.id),
        req.body.message
      );
      sendSuccess(res, result, "Customer notification sent");
    } catch (error) {
      next(error);
    }
  },

  async bulkUpdateStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await orderService.bulkUpdateStatus(
        req.body.orderIds,
        req.body.status,
        req.body.comment,
        req.user?.id
      );
      sendSuccess(res, result, "Bulk order status update completed");
    } catch (error) {
      next(error);
    }
  },

  async exportOrders(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const format = req.query.format === "xlsx" ? "xlsx" : "csv";
      const file = await orderService.exportOrders(
        req.query as AdminOrderListQuery,
        format
      );
      res.setHeader("Content-Type", file.contentType);
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${file.filename}"`
      );
      res.status(200).send(file.content);
    } catch (error) {
      next(error);
    }
  },
};
