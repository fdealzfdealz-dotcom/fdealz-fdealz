import type { IndianAddressForm } from "@/services/checkoutService";

export interface OrderRefund {
  id: string;
  amount: string;
  status: string;
  reason: string | null;
  providerRefundId?: string | null;
  processedAt?: string | null;
  createdAt: string;
}

export interface OrderPayment {
  id?: string;
  provider: string;
  method?: string | null;
  status: string;
  amount?: string;
  providerOrderId?: string | null;
  providerPaymentId?: string | null;
  paidAt?: string | null;
  createdAt?: string;
  refunds?: OrderRefund[];
}

export interface OrderItem {
  id: string;
  productId: string | null;
  productName: string;
  productSlug: string;
  variantName: string | null;
  sku: string;
  imageUrl: string | null;
  quantity: number;
  unitPrice: string;
  totalPrice: string;
  variant?: {
    attributes?: Array<{
      value: string;
      attribute: { name: string };
    }>;
  } | null;
}

export interface OrderShipment {
  id: string;
  carrier: string;
  trackingNumber: string | null;
  awbCode: string | null;
  status: string;
  trackingUrl: string | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
  trackingEvents?: Array<{
    id: string;
    status: string;
    location: string | null;
    description: string;
    occurredAt: string;
  }>;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  subtotal: string;
  discountTotal: string;
  taxTotal: string;
  shippingTotal: string;
  grandTotal: string;
  couponCode: string | null;
  notes?: string | null;
  placedAt: string;
  shippingAddressSnapshot: IndianAddressForm;
  billingAddressSnapshot?: IndianAddressForm;
  items: OrderItem[];
  payments: OrderPayment[];
  statusHistory?: Array<{
    id: string;
    fromStatus?: string | null;
    toStatus: string;
    comment?: string | null;
    createdAt: string;
  }>;
  shipments?: OrderShipment[];
  returnRequests?: Array<{
    id: string;
    returnNumber: string;
    status: string;
    reason?: string;
    requestedAt?: string;
    inspectionPassed: boolean | null;
    items: Array<{ orderItemId: string; quantity: number }>;
    refunds?: OrderRefund[];
  }>;
}
