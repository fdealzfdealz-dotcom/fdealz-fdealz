import { z } from "zod";

export const createRazorpayOrderSchema = z.object({
  body: z.object({
    orderId: z.string().uuid("Invalid order ID"),
  }),
});

export const verifyRazorpayPaymentSchema = z.object({
  body: z.object({
    orderId: z.string().uuid("Invalid order ID"),
    razorpayOrderId: z.string().min(1),
    razorpayPaymentId: z.string().min(1),
    razorpaySignature: z.string().min(1),
  }),
});

export const paymentFailureSchema = z.object({
  body: z.object({
    orderId: z.string().uuid("Invalid order ID"),
    razorpayOrderId: z.string().optional(),
    reason: z.string().trim().max(500).optional(),
  }),
});

export const orderIdParamSchema = z.object({
  params: z.object({
    orderId: z.string().uuid("Invalid order ID"),
  }),
});

export const initiateRefundSchema = z.object({
  params: z.object({
    paymentId: z.string().uuid("Invalid payment ID"),
  }),
  body: z.object({
    amount: z.coerce.number().positive("Refund amount must be positive"),
    reason: z.string().trim().min(3).max(500),
    returnRequestId: z.string().uuid().optional(),
  }),
});
