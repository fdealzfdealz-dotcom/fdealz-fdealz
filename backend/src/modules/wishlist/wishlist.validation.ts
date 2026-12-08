import { z } from "zod";

export const addWishlistItemSchema = z.object({
  body: z.object({
    productId: z.string().uuid("Invalid product ID"),
    variantId: z.string().uuid("Invalid variant ID").optional(),
  }),
});

export const wishlistItemIdParamSchema = z.object({
  params: z.object({
    itemId: z.string().uuid("Invalid wishlist item ID"),
  }),
});
