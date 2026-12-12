import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../middlewares/authenticate";
import { uploadCategoryImage } from "../../middlewares/upload";
import { validate } from "../../middlewares/validate";
import { returnsController } from "../returns/returns.controller";
import {
  customerCreateReturnSchema,
  returnIdParamSchema,
} from "../returns/returns.validation";
import { reviewsController } from "../reviews/reviews.controller";
import {
  createCustomerReviewSchema,
  reviewIdParamSchema,
} from "../reviews/reviews.validation";
import { shiprocketController } from "../shiprocket/shiprocket.controller";
import { customerController } from "./customer.controller";
import {
  addressIdParamSchema,
  createAddressSchema,
  orderIdParamSchema,
  updateAddressSchema,
} from "./customer.validation";

const customerRouter = Router();

customerRouter.use(authenticate);

// Saved Addresses
customerRouter.get("/addresses", customerController.listAddresses);
customerRouter.post(
  "/addresses",
  validate(createAddressSchema),
  customerController.createAddress
);
customerRouter.patch(
  "/addresses/:id",
  validate(updateAddressSchema),
  customerController.updateAddress
);
customerRouter.delete(
  "/addresses/:id",
  validate(addressIdParamSchema),
  customerController.deleteAddress
);

// Order History
customerRouter.get("/orders", customerController.listOrders);
customerRouter.get(
  "/orders/:id",
  validate(orderIdParamSchema),
  customerController.getOrderById
);
customerRouter.get(
  "/orders/:orderId/tracking",
  validate(z.object({ params: z.object({ orderId: z.string().uuid() }) })),
  shiprocketController.getCustomerTracking
);

// Returns
customerRouter.get("/returns", customerController.listReturns);
customerRouter.post(
  "/returns/upload-image",
  uploadCategoryImage.single("image"),
  returnsController.uploadImage
);
customerRouter.post(
  "/returns",
  validate(customerCreateReturnSchema),
  returnsController.requestReturn
);

customerRouter.delete(
  "/returns/:id",
  validate(returnIdParamSchema),
  returnsController.cancelOwn
);

// Reviews
customerRouter.get("/reviews", customerController.listReviews);
customerRouter.post(
  "/reviews",
  validate(createCustomerReviewSchema),
  reviewsController.submit
);

customerRouter.delete(
  "/reviews/:id",
  validate(reviewIdParamSchema),
  reviewsController.removeOwn
);

export { customerRouter };
