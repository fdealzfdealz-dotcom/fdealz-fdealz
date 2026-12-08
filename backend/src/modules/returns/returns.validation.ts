import { ReturnStatus } from "@prisma/client";
import { z } from "zod";

export const returnIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid return request ID"),
  }),
});

export const listReturnsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    status: z.nativeEnum(ReturnStatus).optional(),
  }),
});

export const customerCreateReturnSchema = z.object({
  body: z.object({
    orderId: z.string().uuid("Invalid order ID"),
    reason: z.string().trim().min(5).max(500),
    customerNotes: z.string().trim().max(1000).optional(),
    images: z.array(z.string().url()).max(5).optional(),
    items: z
      .array(
        z.object({
          orderItemId: z.string().uuid(),
          quantity: z.coerce.number().int().min(1),
          reason: z.string().trim().max(300).optional(),
        })
      )
      .min(1),
  }),
});

export const returnDecisionSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid return request ID"),
  }),
  body: z.object({
    adminNotes: z.string().trim().max(500).optional(),
  }),
});

export const returnPickupSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid return request ID"),
  }),
  body: z.object({
    pickupCarrier: z.string().trim().min(2).max(100),
    pickupTrackingNumber: z.string().trim().min(2).max(120),
  }),
});

export const returnInspectionSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid return request ID"),
  }),
  body: z.object({
    inspectionPassed: z.boolean(),
    inspectionNotes: z.string().trim().max(1000).optional(),
  }),
});

export const returnRefundSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid return request ID"),
  }),
  body: z.object({
    amount: z.coerce.number().positive(),
    reason: z.string().trim().min(3).max(500),
  }),
});

export const returnSettingsSchema = z.object({
  body: z.object({
    returnWindowDays: z.coerce.number().int().min(1).max(90),
  }),
});
