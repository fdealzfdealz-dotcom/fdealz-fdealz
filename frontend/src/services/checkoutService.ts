import type { ApiResponse } from "@/types";
import type { OrderDetail } from "@/types/order";
import { apiRequest } from "./apiClient";

export interface IndianAddressForm {
  fullName: string;
  mobile: string;
  email: string;
  houseNumber: string;
  street: string;
  area: string;
  landmark?: string;
  city: string;
  state: string;
  pinCode: string;
}

export interface PinServiceability {
  serviceable: boolean;
  pinCode: string;
  estimatedDays: number;
  codAvailable: boolean;
  shippingFee: number;
}

export interface CheckoutPreviewResponse {
  items: Array<{
    variantId: string;
    productName: string;
    variantName: string;
    sku: string;
    quantity: number;
    unitPrice: string;
    taxAmount: string;
    lineTotal: string;
  }>;
  shipping: PinServiceability;
  pricing: {
    subtotal: string;
    discountTotal: string;
    taxTotal: string;
    shippingTotal: string;
    grandTotal: string;
    couponCode: string | null;
  };
  checkoutExpiresAt: string;
}

export const checkoutService = {
  checkPin(pinCode: string, subtotal: number) {
    return apiRequest<ApiResponse<PinServiceability>>(
      `/checkout/serviceability/${pinCode}?subtotal=${subtotal}`
    );
  },

  preview(address: IndianAddressForm, couponCode?: string) {
    return apiRequest<ApiResponse<CheckoutPreviewResponse>>(
      "/checkout/preview",
      {
        method: "POST",
        body: JSON.stringify({ address, couponCode: couponCode || undefined }),
      }
    );
  },

  confirm(payload: {
    address: IndianAddressForm;
    paymentMethod: "RAZORPAY" | "STRIPE" | "COD" | "BANK_TRANSFER";
    couponCode?: string;
    idempotencyKey: string;
    checkoutExpiresAt?: string;
  }) {
    return apiRequest<ApiResponse<OrderDetail>>("/checkout/confirm", {
      method: "POST",
      headers: {
        "Idempotency-Key": payload.idempotencyKey,
      },
      body: JSON.stringify(payload),
    });
  },
};
