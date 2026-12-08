import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import { inventoryService } from "./inventory.service";

export const inventoryController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await inventoryService.list(
        req.query as {
          page?: number;
          limit?: number;
          search?: string;
          lowStockOnly?: boolean;
        }
      );
      sendSuccess(res, result, "Inventory fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async getLowStock(
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const alerts = await inventoryService.getLowStockAlerts();
      sendSuccess(res, alerts, "Low-stock alerts fetched");
    } catch (error) {
      next(error);
    }
  },

  async getReports(
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const report = await inventoryService.getReports();
      sendSuccess(res, report, "Inventory report generated");
    } catch (error) {
      next(error);
    }
  },

  async getHistory(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await inventoryService.getHistory(
        String(req.params.variantId),
        req.query as { page?: number; limit?: number }
      );
      sendSuccess(res, result, "Stock history fetched");
    } catch (error) {
      next(error);
    }
  },

  async adjust(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await inventoryService.adjustStock(req.body, req.user?.id);
      sendSuccess(res, result, "Stock adjusted successfully");
    } catch (error) {
      next(error);
    }
  },

  async bulkImport(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await inventoryService.bulkImport(
        req.body.items,
        req.user?.id
      );
      sendSuccess(res, result, "Bulk inventory import completed");
    } catch (error) {
      next(error);
    }
  },

  async releaseExpired(
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await inventoryService.releaseExpiredCheckouts();
      sendSuccess(res, result, "Expired checkouts released");
    } catch (error) {
      next(error);
    }
  },
};
