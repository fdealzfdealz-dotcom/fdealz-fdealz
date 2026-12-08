import { OrderStatus, PaymentStatus, ShipmentStatus } from "@prisma/client";
import { z } from "zod";

export const listOrdersSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    search: z.string().trim().optional(),
    status: z.nativeEnum(OrderStatus).optional(),
    paymentStatus: z.nativeEnum(PaymentStatus).optional(),
  }),
});

export const orderIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid order ID"),
  }),
});

export const updateOrderStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid order ID"),
  }),
  body: z.object({
    status: z.nativeEnum(OrderStatus),
    comment: z.string().trim().max(500).optional(),
  }),
});

export const cancelOrderSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid order ID"),
  }),
  body: z.object({
    reason: z.string().trim().min(3).max(500),
  }),
});

export const fulfillmentSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid order ID"),
  }),
  body: z.object({
    carrier: z.string().trim().min(2).max(100),
    trackingNumber: z.string().trim().min(2).max(120),
    trackingUrl: z.string().url().optional(),
    status: z.nativeEnum(ShipmentStatus).default(ShipmentStatus.IN_TRANSIT),
    location: z.string().trim().max(160).optional(),
    description: z.string().trim().max(300).optional(),
  }),
});
