import type { ApiResponse } from "@/types";
import { apiRequest } from "./apiClient";

export interface BackendWishlistItem {
  id: string;
  productId: string;
  variantId: string | null;
  product: {
    id: string;
    name: string;
    slug: string;
    basePrice: string;
    brand: { name: string } | null;
    images: Array<{ url: string }>;
  };
}

export const wishlistService = {
  getWishlist() {
    return apiRequest<ApiResponse<{ id: string; items: BackendWishlistItem[] }>>(
      "/wishlist"
    );
  },

  addItem(productId: string, variantId?: string) {
    return apiRequest<ApiResponse<{ id: string; items: BackendWishlistItem[] }>>(
      "/wishlist/items",
      {
        method: "POST",
        body: JSON.stringify({ productId, variantId }),
      }
    );
  },

  removeItem(itemId: string) {
    return apiRequest<ApiResponse<{ id: string; items: BackendWishlistItem[] }>>(
      `/wishlist/items/${itemId}`,
      { method: "DELETE" }
    );
  },

  moveToCart(itemId: string) {
    return apiRequest<ApiResponse<unknown>>(
      `/wishlist/items/${itemId}/move-to-cart`,
      { method: "POST" }
    );
  },
};
