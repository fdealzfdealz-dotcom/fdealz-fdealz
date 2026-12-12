import type { IndianAddressForm } from "@/services/checkoutService";

export interface OrderPayment {
  provider: string;
  status: string;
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
}

export interface OrderShipment {
  id: string;
  carrier: string;
  trackingNumber: string | null;
  awbCode: string | null;
  status: string;
  trackingUrl: string | null;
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
  placedAt: string;
  shippingAddressSnapshot: IndianAddressForm;
  items: OrderItem[];
  payments: OrderPayment[];
  statusHistory?: Array<{ id: string; toStatus: string; createdAt: string }>;
  shipments?: OrderShipment[];
  returnRequests?: Array<{
    id: string;
    returnNumber: string;
    status: string;
    inspectionPassed: boolean | null;
    items: Array<{ orderItemId: string; quantity: number }>;
  }>;
}
