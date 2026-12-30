import {
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  ShipmentStatus,
} from "@prisma/client";
import { z } from "zod";

export const listOrdersSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    search: z.string().trim().optional(),
    status: z.nativeEnum(OrderStatus).optional(),
    paymentStatus: z.nativeEnum(PaymentStatus).optional(),
    paymentMethod: z.nativeEnum(PaymentProvider).optional(),
    startDate: z.string().trim().optional(),
    endDate: z.string().trim().optional(),
    product: z.string().trim().optional(),
    categoryId: z.string().trim().optional(),
    customer: z.string().trim().optional(),
    minAmount: z.coerce.number().nonnegative().optional(),
    maxAmount: z.coerce.number().nonnegative().optional(),
    location: z.string().trim().optional(),
    shipmentStatus: z.nativeEnum(ShipmentStatus).optional(),
    format: z.enum(["csv", "xlsx"]).optional(),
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

export const updateOrderNotesSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid order ID"),
  }),
  body: z.object({
    notes: z.string().max(5000),
  }),
});

export const notifyOrderSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid order ID"),
  }),
  body: z.object({
    message: z.string().trim().max(1000).optional(),
  }),
});

export const bulkOrderStatusSchema = z.object({
  body: z.object({
    orderIds: z.array(z.string().uuid("Invalid order ID")).min(1).max(100),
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
