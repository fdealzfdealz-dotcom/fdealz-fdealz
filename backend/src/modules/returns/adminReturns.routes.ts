import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import { validate } from "../../middlewares/validate";
import { returnsController } from "./returns.controller";
import {
  listReturnsSchema,
  returnDecisionSchema,
  returnInspectionSchema,
  returnPickupSchema,
  returnRefundSchema,
  returnSettingsSchema,
} from "./returns.validation";

const adminReturnsRouter = Router();

adminReturnsRouter.use(
  authenticate,
  authorize("SUPER_ADMIN", "ORDER_MANAGER", "CUSTOMER_SUPPORT")
);

adminReturnsRouter.get(
  "/",
  requirePermission("orders:read"),
  validate(listReturnsSchema),
  returnsController.listAdmin
);

adminReturnsRouter.get(
  "/settings",
  requirePermission("orders:read"),
  returnsController.getSettings
);

adminReturnsRouter.put(
  "/settings",
  requirePermission("settings:write"),
  validate(returnSettingsSchema),
  returnsController.updateSettings
);

adminReturnsRouter.patch(
  "/:id/approve",
  requirePermission("orders:write"),
  validate(returnDecisionSchema),
  returnsController.approve
);

adminReturnsRouter.patch(
  "/:id/reject",
  requirePermission("orders:write"),
  validate(returnDecisionSchema),
  returnsController.reject
);

adminReturnsRouter.patch(
  "/:id/pickup",
  requirePermission("orders:write"),
  validate(returnPickupSchema),
  returnsController.schedulePickup
);

adminReturnsRouter.patch(
  "/:id/exchange",
  requirePermission("orders:write"),
  returnsController.selectExchange
);

adminReturnsRouter.patch(
  "/:id/inspect",
  requirePermission("orders:write"),
  validate(returnInspectionSchema),
  returnsController.inspect
);

adminReturnsRouter.post(
  "/:id/refund",
  requirePermission("orders:write"),
  validate(returnRefundSchema),
  returnsController.refund
);

export { adminReturnsRouter };
