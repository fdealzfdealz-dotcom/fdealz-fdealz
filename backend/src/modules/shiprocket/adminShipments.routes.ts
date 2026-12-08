import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import { validate } from "../../middlewares/validate";
import { shiprocketController } from "./shiprocket.controller";
import {
  assignAwbSchema,
  createShipmentSchema,
  serviceabilityQuerySchema,
  shipmentIdParamSchema,
} from "./shiprocket.validation";

const adminShipmentsRouter = Router();

adminShipmentsRouter.use(
  authenticate,
  authorize("SUPER_ADMIN", "ORDER_MANAGER")
);

adminShipmentsRouter.get(
  "/",
  requirePermission("orders:read"),
  shiprocketController.list
);

adminShipmentsRouter.get(
  "/serviceability",
  requirePermission("orders:read"),
  validate(serviceabilityQuerySchema),
  shiprocketController.checkServiceability
);

adminShipmentsRouter.post(
  "/",
  requirePermission("orders:write"),
  validate(createShipmentSchema),
  shiprocketController.create
);

adminShipmentsRouter.post(
  "/:id/assign-awb",
  requirePermission("orders:write"),
  validate(assignAwbSchema),
  shiprocketController.assignAwb
);

adminShipmentsRouter.post(
  "/:id/label",
  requirePermission("orders:write"),
  validate(shipmentIdParamSchema),
  shiprocketController.generateLabel
);

adminShipmentsRouter.post(
  "/:id/pickup",
  requirePermission("orders:write"),
  validate(shipmentIdParamSchema),
  shiprocketController.requestPickup
);

adminShipmentsRouter.post(
  "/:id/sync-tracking",
  requirePermission("orders:write"),
  validate(shipmentIdParamSchema),
  shiprocketController.syncTracking
);

adminShipmentsRouter.post(
  "/:id/cancel",
  requirePermission("orders:write"),
  validate(shipmentIdParamSchema),
  shiprocketController.cancel
);

export { adminShipmentsRouter };
