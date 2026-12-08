import { Router } from "express";
import { prisma } from "../../config/prisma";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import { validate } from "../../middlewares/validate";
import { sendSuccess } from "../../utils/apiResponse";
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
  async (_req, res, next) => {
    try {
      const payments = await prisma.payment.findMany({
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          order: { select: { id: true, orderNumber: true } },
          refunds: true,
        },
      });
      sendSuccess(res, payments, "Payments fetched");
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
