import type { Prisma } from "@prisma/client";
import { Router } from "express";
import { prisma } from "../../config/prisma";
import { orderSearchFilter } from "../orders/orderSearch";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import { validate } from "../../middlewares/validate";
import { sendSuccess } from "../../utils/apiResponse";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { paymentController } from "./payments.controller";
import { initiateRefundSchema } from "./payments.validation";

const adminPaymentsRouter = Router();

adminPaymentsRouter.use(
  authenticate,
  authorize("SUPER_ADMIN", "ORDER_MANAGER")
);

adminPaymentsRouter.get(
  "/",
  requirePermission("orders:read"),
  async (req, res, next) => {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const search =
        typeof req.query.search === "string" ? req.query.search.trim() : "";
      const where: Prisma.PaymentWhereInput = search
        ? { order: orderSearchFilter(search) }
        : {};
      const [items, total] = await Promise.all([
        prisma.payment.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
          include: {
            order: { select: { id: true, orderNumber: true, status: true } },
            refunds: { orderBy: { createdAt: "desc" } },
          },
        }),
        prisma.payment.count({ where }),
      ]);
      sendSuccess(
        res,
        { items, pagination: buildPaginationMeta(total, page, limit) },
        "Payments fetched"
      );
    } catch (error) {
      next(error);
    }
  }
);

adminPaymentsRouter.post(
  "/:paymentId/refund",
  requirePermission("orders:write"),
  validate(initiateRefundSchema),
  paymentController.initiateRefund
);

export { adminPaymentsRouter };
