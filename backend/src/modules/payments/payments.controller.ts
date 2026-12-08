import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import { paymentService } from "./payments.service";

export const paymentController = {
  async createOrder(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await paymentService.createRazorpayOrder(
        req.body.orderId,
        req.user?.id
      );
      sendSuccess(res, result, "Razorpay order created", 201);
    } catch (error) {
      next(error);
    }
  },

  async verifyPayment(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await paymentService.verifyAndCapturePayment(req.body);
      sendSuccess(res, result, "Payment verified successfully");
    } catch (error) {
      next(error);
    }
  },

  async recordFailure(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await paymentService.recordPaymentFailure(req.body);
      sendSuccess(res, result, "Payment failure recorded");
    } catch (error) {
      next(error);
    }
  },

  async retryPayment(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await paymentService.retryPayment(
        String(req.params.orderId),
        req.user?.id
      );
      sendSuccess(res, result, "Payment retry order created");
    } catch (error) {
      next(error);
    }
  },

  async getStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await paymentService.getPaymentStatus(
        String(req.params.orderId),
        req.user?.id
      );
      sendSuccess(res, result, "Payment status fetched");
    } catch (error) {
      next(error);
    }
  },

  async webhook(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const eventId =
        req.header("x-razorpay-event-id") ??
        `evt_${req.body?.event ?? "unknown"}_${req.body?.created_at ?? Date.now()}`;
      const result = await paymentService.handleWebhook({
        rawBody: req.rawBody,
        signature: req.header("x-razorpay-signature"),
        eventId,
        payload: req.body,
      });
      sendSuccess(res, result, "Webhook processed");
    } catch (error) {
      next(error);
    }
  },

  async initiateRefund(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const refund = await paymentService.initiateRefund({
        paymentId: String(req.params.paymentId),
        amount: req.body.amount,
        reason: req.body.reason,
        returnRequestId: req.body.returnRequestId,
      });
      sendSuccess(res, refund, "Refund initiated", 201);
    } catch (error) {
      next(error);
    }
  },
};
