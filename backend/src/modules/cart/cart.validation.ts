import { z } from "zod";

export const addCartItemSchema = z.object({
  body: z.object({
    variantId: z.string().uuid("Invalid variant ID"),
    quantity: z.coerce.number().int().min(1).max(99),
  }),
});

export const updateCartItemSchema = z.object({
  params: z.object({
    itemId: z.string().uuid("Invalid cart item ID"),
  }),
  body: z.object({
    quantity: z.coerce.number().int().min(0).max(99),
  }),
});

export const cartItemIdParamSchema = z.object({
  params: z.object({
    itemId: z.string().uuid("Invalid cart item ID"),
  }),
});

export const applyCouponSchema = z.object({
  body: z.object({
    couponCode: z.string().trim().min(1).max(50),
  }),
});
