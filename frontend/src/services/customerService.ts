import type { ApiResponse } from "@/types";
import { apiRequest } from "./apiClient";

export interface CustomerAddress {
  id: string;
  label: string | null;
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}

export interface CustomerOrder {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  grandTotal: string;
  placedAt: string;
  items: Array<{ id: string; productName: string; quantity: number; totalPrice: string }>;
  shipments?: Array<{
    id: string;
    carrier: string;
    trackingNumber: string | null;
    awbCode: string | null;
    status: string;
    trackingUrl: string | null;
  }>;
}

export interface CustomerReturn {
  id: string;
  returnNumber: string;
  status: string;
  reason: string;
  requestedAt: string;
}

export interface CustomerReview {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  product: { id: string; name: string; slug: string };
}

export const customerService = {
  listAddresses() {
    return apiRequest<ApiResponse<CustomerAddress[]>>("/customer/addresses");
  },

  createAddress(payload: Omit<CustomerAddress, "id" | "label" | "addressLine2"> & { label?: string; addressLine2?: string }) {
    return apiRequest<ApiResponse<CustomerAddress>>("/customer/addresses", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  deleteAddress(id: string) {
    return apiRequest<ApiResponse<CustomerAddress>>(
      `/customer/addresses/${id}`,
      { method: "DELETE" }
    );
  },

  listOrders() {
    return apiRequest<
      ApiResponse<{ items: CustomerOrder[]; pagination: { page: number; total: number } }>
    >("/customer/orders");
  },

  listReturns() {
    return apiRequest<ApiResponse<CustomerReturn[]>>("/customer/returns");
  },

  listReviews() {
    return apiRequest<ApiResponse<CustomerReview[]>>("/customer/reviews");
  },

  trackOrder(orderId: string) {
    return apiRequest<
      ApiResponse<{
        orderId: string;
        orderNumber: string;
        orderStatus: string;
        shipments: Array<{
          id: string;
          carrier: string;
          trackingNumber: string | null;
          trackingUrl: string | null;
          status: string;
        }>;
      }>
    >(`/customer/orders/${orderId}/tracking`);
  },
};
