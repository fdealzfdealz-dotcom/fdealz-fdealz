import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import { validate } from "../../middlewares/validate";
import { reviewsController } from "./reviews.controller";
import {
  createAdminReviewSchema,
  listAdminReviewsSchema,
  moderateReviewSchema,
  reviewIdParamSchema,
} from "./reviews.validation";

const adminReviewsRouter = Router();

adminReviewsRouter.use(
  authenticate,
  authorize("SUPER_ADMIN", "CUSTOMER_SUPPORT", "PRODUCT_MANAGER")
);

adminReviewsRouter.get(
  "/",
  requirePermission("catalog:read"),
  validate(listAdminReviewsSchema),
  reviewsController.listAdmin
);

adminReviewsRouter.get(
  "/analytics",
  requirePermission("catalog:read"),
  reviewsController.analytics
);

adminReviewsRouter.post(
  "/",
  requirePermission("catalog:write"),
  validate(createAdminReviewSchema),
  reviewsController.createAdmin
);

adminReviewsRouter.patch(
  "/:id/moderate",
  requirePermission("catalog:write"),
  validate(moderateReviewSchema),
  reviewsController.moderate
);

adminReviewsRouter.patch(
  "/:id/reply",
  requirePermission("catalog:write"),
  reviewsController.reply
);

adminReviewsRouter.delete(
  "/:id",
  requirePermission("catalog:write"),
  validate(reviewIdParamSchema),
  reviewsController.remove
);

export { adminReviewsRouter };
