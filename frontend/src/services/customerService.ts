import type { ApiResponse } from "@/types";
import type { OrderDetail } from "@/types/order";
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

export type CustomerOrder = Pick<
  OrderDetail,
  | "id"
  | "orderNumber"
  | "status"
  | "paymentStatus"
  | "grandTotal"
  | "placedAt"
  | "items"
  | "payments"
  | "shipments"
>;

export interface CustomerReturn {
  id: string;
  returnNumber: string;
  status: string;
  reason: string;
  requestedAt: string;
  orderId: string;
  adminNotes: string | null;
  inspectionPassed: boolean | null;
  order: { orderNumber: string };
}

export interface CustomerReview {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  status: string;
  product: { id: string; name: string; slug: string };
}

type AddressPayload = Omit<CustomerAddress, "id" | "label" | "addressLine2"> & {
  label?: string;
  addressLine2?: string;
};

export const customerService = {
  listAddresses() {
    return apiRequest<ApiResponse<CustomerAddress[]>>("/customer/addresses");
  },

  createAddress(payload: AddressPayload) {
    return apiRequest<ApiResponse<CustomerAddress>>("/customer/addresses", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  updateAddress(id: string, payload: Partial<AddressPayload>) {
    return apiRequest<ApiResponse<CustomerAddress>>(
      `/customer/addresses/${id}`,
      { method: "PATCH", body: JSON.stringify(payload) }
    );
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
    >("/customer/orders?limit=50");
  },

  getOrder(id: string) {
    return apiRequest<ApiResponse<OrderDetail>>(`/customer/orders/${id}`);
  },

  listReturns() {
    return apiRequest<ApiResponse<CustomerReturn[]>>("/customer/returns");
  },

  createReturn(payload: {
    orderId: string;
    reason: string;
    customerNotes?: string;
    items: Array<{ orderItemId: string; quantity: number }>;
  }) {
    return apiRequest("/customer/returns", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  cancelReturn(id: string) {
    return apiRequest(`/customer/returns/${id}`, { method: "DELETE" });
  },

  listReviews() {
    return apiRequest<ApiResponse<CustomerReview[]>>("/customer/reviews");
  },

  /** Writes the review of a product, replacing an earlier one. */
  saveReview(payload: {
    productId: string;
    rating: number;
    title: string;
    comment: string;
  }) {
    return apiRequest("/customer/reviews", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  deleteReview(id: string) {
    return apiRequest(`/customer/reviews/${id}`, { method: "DELETE" });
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
