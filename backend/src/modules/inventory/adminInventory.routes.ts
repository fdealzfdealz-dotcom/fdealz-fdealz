import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import { validate } from "../../middlewares/validate";
import { inventoryController } from "./inventory.controller";
import {
  adjustInventorySchema,
  bulkImportInventorySchema,
  listInventorySchema,
  variantIdParamSchema,
} from "./inventory.validation";

const adminInventoryRouter = Router();

adminInventoryRouter.use(
  authenticate,
  authorize("SUPER_ADMIN", "INVENTORY_MANAGER")
);

adminInventoryRouter.get(
  "/",
  requirePermission("inventory:read"),
  validate(listInventorySchema),
  inventoryController.list
);

adminInventoryRouter.get(
  "/low-stock",
  requirePermission("inventory:read"),
  inventoryController.getLowStock
);

adminInventoryRouter.get(
  "/reports",
  requirePermission("inventory:read"),
  inventoryController.getReports
);

adminInventoryRouter.get(
  "/movements",
  requirePermission("inventory:read"),
  inventoryController.getAllMovements
);

adminInventoryRouter.get(
  "/export",
  requirePermission("inventory:read"),
  inventoryController.exportReport
);

adminInventoryRouter.get(
  "/:variantId/history",
  requirePermission("inventory:read"),
  validate(variantIdParamSchema),
  inventoryController.getHistory
);

adminInventoryRouter.post(
  "/adjust",
  requirePermission("inventory:write"),
  validate(adjustInventorySchema),
  inventoryController.adjust
);

adminInventoryRouter.post(
  "/bulk-import",
  requirePermission("inventory:write"),
  validate(bulkImportInventorySchema),
  inventoryController.bulkImport
);

adminInventoryRouter.post(
  "/release-expired",
  requirePermission("inventory:write"),
  inventoryController.releaseExpired
);

export { adminInventoryRouter };
