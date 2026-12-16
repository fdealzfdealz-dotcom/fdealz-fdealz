import type { ApiResponse } from "@/types";
import { apiRequest } from "./apiClient";

export interface BackendCartItem {
  id: string;
  variantId: string;
  quantity: number;
  unitPriceSnapshot: string;
  /** Price per unit after the quantity discount (set by the server) */
  unitPrice?: string;
  /** % off from the quantity discount, 0 when none applies */
  quantityDiscountPercent?: number;
  variant: {
    id: string;
    sku: string;
    name: string;
    price: string;
    product: {
      id: string;
      name: string;
      slug: string;
      taxRate: string;
      images: Array<{ url: string }>;
    };
  };
}

export interface BackendCartTotals {
  subtotal: string;
  discountTotal: string;
  taxTotal: string;
  shippingEstimate: string;
  grandTotal: string;
  couponCode: string | null;
}

export interface AvailableCoupon {
  code: string;
  description: string | null;
  discountType: "PERCENTAGE" | "FIXED_AMOUNT" | "FREE_SHIPPING";
  discountValue: string;
  minOrderAmount: string | null;
  maxDiscountAmount: string | null;
}

export interface BackendCartResponse {
  cart: {
    id: string;
    items: BackendCartItem[];
  };
  totals: BackendCartTotals;
}

export const cartService = {
  getCart(couponCode?: string) {
    const qs = couponCode ? `?couponCode=${encodeURIComponent(couponCode)}` : "";
    return apiRequest<ApiResponse<BackendCartResponse>>(`/cart${qs}`);
  },

  addItem(variantId: string, quantity: number) {
    return apiRequest<ApiResponse<BackendCartResponse>>("/cart/items", {
      method: "POST",
      body: JSON.stringify({ variantId, quantity }),
    });
  },

  updateItem(itemId: string, quantity: number) {
    return apiRequest<ApiResponse<BackendCartResponse>>(
      `/cart/items/${itemId}`,
      {
        method: "PATCH",
        body: JSON.stringify({ quantity }),
      }
    );
  },

  removeItem(itemId: string) {
    return apiRequest<ApiResponse<BackendCartResponse>>(
      `/cart/items/${itemId}`,
      {
        method: "DELETE",
      }
    );
  },

  listCoupons() {
    return apiRequest<ApiResponse<AvailableCoupon[]>>("/cart/coupons");
  },

  applyCoupon(couponCode: string) {
    return apiRequest<ApiResponse<BackendCartResponse>>("/cart/apply-coupon", {
      method: "POST",
      body: JSON.stringify({ couponCode }),
    });
  },

  mergeAfterLogin() {
    return apiRequest<ApiResponse<BackendCartResponse>>("/cart/merge", {
      method: "POST",
    });
  },
};
