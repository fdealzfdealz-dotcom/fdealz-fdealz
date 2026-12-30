import type { InventoryMovementType } from "@prisma/client";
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
          stockFilter?: "all" | "in_stock" | "low_stock" | "out_of_stock";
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

  async getAllMovements(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await inventoryService.getAllMovements({
        page: req.query.page ? Number(req.query.page) : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
        type: req.query.type
          ? (String(req.query.type) as InventoryMovementType)
          : undefined,
        search: req.query.search ? String(req.query.search) : undefined,
      });
      sendSuccess(res, result, "Inventory movement history fetched");
    } catch (error) {
      next(error);
    }
  },

  async exportReport(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const format = req.query.format === "xlsx" ? "xlsx" : "csv";
      const file = await inventoryService.exportReport(format);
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
