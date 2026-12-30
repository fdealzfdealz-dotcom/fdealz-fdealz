import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import { validate } from "../../middlewares/validate";
import { orderController } from "./orders.controller";
import {
  bulkOrderStatusSchema,
  cancelOrderSchema,
  fulfillmentSchema,
  listOrdersSchema,
  notifyOrderSchema,
  orderIdParamSchema,
  updateOrderNotesSchema,
  updateOrderStatusSchema,
} from "./orders.validation";

const adminOrdersRouter = Router();

adminOrdersRouter.use(
  authenticate,
  authorize("SUPER_ADMIN", "ORDER_MANAGER", "CUSTOMER_SUPPORT")
);

adminOrdersRouter.get(
  "/",
  requirePermission("orders:read"),
  validate(listOrdersSchema),
  orderController.list
);

adminOrdersRouter.get(
  "/export",
  requirePermission("orders:read"),
  validate(listOrdersSchema),
  orderController.exportOrders
);

adminOrdersRouter.post(
  "/bulk-status",
  requirePermission("orders:write"),
  validate(bulkOrderStatusSchema),
  orderController.bulkUpdateStatus
);

adminOrdersRouter.get(
  "/:id",
  requirePermission("orders:read"),
  validate(orderIdParamSchema),
  orderController.getById
);

adminOrdersRouter.get(
  "/:id/invoice",
  requirePermission("orders:read"),
  validate(orderIdParamSchema),
  orderController.getInvoice
);

adminOrdersRouter.patch(
  "/:id/status",
  requirePermission("orders:write"),
  validate(updateOrderStatusSchema),
  orderController.updateStatus
);

adminOrdersRouter.patch(
  "/:id/notes",
  requirePermission("orders:write"),
  validate(updateOrderNotesSchema),
  orderController.updateNotes
);

adminOrdersRouter.post(
  "/:id/notify",
  requirePermission("orders:write"),
  validate(notifyOrderSchema),
  orderController.notify
);

adminOrdersRouter.post(
  "/:id/cancel",
  requirePermission("orders:write"),
  validate(cancelOrderSchema),
  orderController.cancel
);

adminOrdersRouter.post(
  "/:id/fulfillment",
  requirePermission("orders:write"),
  validate(fulfillmentSchema),
  orderController.addFulfillment
);

export { adminOrdersRouter };
