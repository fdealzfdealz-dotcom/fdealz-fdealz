import type { ApiResponse } from "@/types";
import { apiRequest } from "./apiClient";

export interface RazorpayOrderSession {
  orderId: string;
  orderNumber: string;
  razorpayOrderId: string;
  amountPaise: number;
  currency: string;
  keyId: string;
}

export const paymentService = {
  createRazorpayOrder(orderId: string) {
    return apiRequest<ApiResponse<RazorpayOrderSession>>(
      "/payments/razorpay/create-order",
      {
        method: "POST",
        body: JSON.stringify({ orderId }),
      }
    );
  },

  verifyRazorpayPayment(payload: {
    orderId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
  }) {
    return apiRequest<
      ApiResponse<{
        alreadyCaptured: boolean;
        order: { id: string; orderNumber: string; status: string; paymentStatus: string };
      }>
    >("/payments/razorpay/verify", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  recordFailure(orderId: string, reason?: string) {
    return apiRequest<ApiResponse<unknown>>("/payments/razorpay/failure", {
      method: "POST",
      body: JSON.stringify({ orderId, reason }),
    });
  },

  retryPayment(orderId: string) {
    return apiRequest<ApiResponse<RazorpayOrderSession>>(
      `/payments/razorpay/${orderId}/retry`,
      { method: "POST" }
    );
  },
};
