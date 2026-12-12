import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { contactRateLimiter } from "../../middlewares/rateLimiter";
import { requirePermission } from "../../middlewares/requirePermission";
import { validate } from "../../middlewares/validate";
import { ADMIN_ROLES } from "../auth/auth.types";
import { contactController } from "./contact.controller";
import {
  contactMessageIdSchema,
  createContactMessageSchema,
  listContactMessagesSchema,
  updateContactMessageSchema,
} from "./contact.validation";

const contactRouter = Router();

contactRouter.post(
  "/",
  contactRateLimiter,
  validate(createContactMessageSchema),
  contactController.submit
);

const adminMessagesRouter = Router();

adminMessagesRouter.use(authenticate, authorize(...ADMIN_ROLES));

adminMessagesRouter.get(
  "/",
  requirePermission("customers:read"),
  validate(listContactMessagesSchema),
  contactController.list
);
adminMessagesRouter.patch(
  "/:id",
  requirePermission("customers:read"),
  validate(updateContactMessageSchema),
  contactController.update
);
adminMessagesRouter.delete(
  "/:id",
  requirePermission("users:write"),
  validate(contactMessageIdSchema),
  contactController.remove
);

export { adminMessagesRouter, contactRouter };
