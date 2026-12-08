import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import { dashboardRepository } from "./dashboard.repository";

export const dashboardController = {
  async getMetrics(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const startDate =
        typeof req.query.startDate === "string" && req.query.startDate
          ? new Date(req.query.startDate)
          : undefined;
      const endDate =
        typeof req.query.endDate === "string" && req.query.endDate
          ? new Date(req.query.endDate)
          : undefined;

      const metrics = await dashboardRepository.getMetrics(startDate, endDate);
      sendSuccess(res, metrics, "Dashboard metrics fetched from database");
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
      const metrics = await dashboardRepository.getMetrics();
      const format = req.query.format === "csv" ? "csv" : "json";

      if (format === "csv") {
        const rows = [
          "Metric,Value",
          `Total Revenue,${metrics.totalRevenue}`,
          `Average Order Value,${metrics.averageOrderValue}`,
          `Daily Sales,${metrics.dailySales.amount}`,
          `Monthly Sales,${metrics.monthlySales.amount}`,
          `Total Orders,${metrics.totalOrders}`,
          `Pending Orders,${metrics.pendingOrders}`,
          `Delivered Orders,${metrics.deliveredOrders}`,
          `Customers,${metrics.customers}`,
          `Low Stock SKUs,${metrics.lowStock.length}`,
        ];
        res.setHeader("Content-Type", "text/csv");
        res.setHeader(
          "Content-Disposition",
          "attachment; filename=admin-dashboard-report.csv"
        );
        res.status(200).send(rows.join("\n"));
        return;
      }

      sendSuccess(res, metrics, "Report exported");
    } catch (error) {
      next(error);
    }
  },
};
