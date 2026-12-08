import { z } from "zod";

export const addressIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid address ID"),
  }),
});

export const orderIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid order ID"),
  }),
});

export const createAddressSchema = z.object({
  body: z.object({
    label: z.string().trim().max(50).optional(),
    fullName: z.string().trim().min(2).max(120),
    phone: z.string().trim().min(6).max(20),
    addressLine1: z.string().trim().min(3).max(250),
    addressLine2: z.string().trim().max(250).optional(),
    city: z.string().trim().min(2).max(100),
    state: z.string().trim().min(2).max(100),
    postalCode: z.string().trim().min(3).max(20),
    country: z.string().trim().length(2).default("IN"),
    isDefault: z.boolean().optional(),
  }),
});

export const updateAddressSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid address ID"),
  }),
  body: createAddressSchema.shape.body.partial(),
});

export const createReturnSchema = z.object({
  body: z.object({
    orderId: z.string().uuid("Invalid order ID"),
    reason: z.string().trim().min(5).max(500),
    customerNotes: z.string().trim().max(1000).optional(),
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

export const createReviewSchema = z.object({
  body: z.object({
    productId: z.string().uuid("Invalid product ID"),
    rating: z.coerce.number().int().min(1).max(5),
    title: z.string().trim().max(160).optional(),
    comment: z.string().trim().max(2000).optional(),
  }),
});
