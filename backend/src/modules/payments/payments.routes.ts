import { Router } from "express";
import { optionalAuthenticate } from "../../middlewares/optionalAuthenticate";
import { validate } from "../../middlewares/validate";
import { paymentController } from "./payments.controller";
import {
  createRazorpayOrderSchema,
  orderIdParamSchema,
  paymentFailureSchema,
  verifyRazorpayPaymentSchema,
} from "./payments.validation";

const paymentsRouter = Router();

paymentsRouter.post(
  "/razorpay/create-order",
  optionalAuthenticate,
  validate(createRazorpayOrderSchema),
  paymentController.createOrder
);

paymentsRouter.post(
  "/razorpay/verify",
  optionalAuthenticate,
  validate(verifyRazorpayPaymentSchema),
  paymentController.verifyPayment
);

paymentsRouter.post(
  "/razorpay/failure",
  optionalAuthenticate,
  validate(paymentFailureSchema),
  paymentController.recordFailure
);

paymentsRouter.post(
  "/razorpay/:orderId/retry",
  optionalAuthenticate,
  validate(orderIdParamSchema),
  paymentController.retryPayment
);

paymentsRouter.get(
  "/:orderId/status",
  optionalAuthenticate,
  validate(orderIdParamSchema),
  paymentController.getStatus
);

paymentsRouter.post("/razorpay/webhook", paymentController.webhook);

export { paymentsRouter };
