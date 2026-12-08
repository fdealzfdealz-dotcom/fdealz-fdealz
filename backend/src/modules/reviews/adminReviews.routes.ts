import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import { validate } from "../../middlewares/validate";
import { reviewsController } from "./reviews.controller";
import {
  listAdminReviewsSchema,
  moderateReviewSchema,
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

adminReviewsRouter.patch(
  "/:id/moderate",
  requirePermission("catalog:write"),
  validate(moderateReviewSchema),
  reviewsController.moderate
);

export { adminReviewsRouter };
