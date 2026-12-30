import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import { validate } from "../../middlewares/validate";
import { sendSuccess } from "../../utils/apiResponse";
import { getShippingConfig, saveShippingConfig } from "../checkout/shipping.service";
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

adminShipmentsRouter.get(
  "/config",
  requirePermission("orders:read"),
  async (_req, res, next) => {
    try {
      const cfg = await getShippingConfig();
      sendSuccess(res, cfg, "Shipping configuration fetched");
    } catch (error) {
      next(error);
    }
  }
);

adminShipmentsRouter.put(
  "/config",
  requirePermission("orders:write"),
  async (req, res, next) => {
    try {
      const cfg = await saveShippingConfig(req.body);
      sendSuccess(res, cfg, "Shipping configuration saved");
    } catch (error) {
      next(error);
    }
  }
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
