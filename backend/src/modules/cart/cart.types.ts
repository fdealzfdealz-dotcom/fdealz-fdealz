export interface CartActor {
  userId?: string;
  sessionId?: string;
}

export interface AddCartItemDTO {
  variantId: string;
  quantity: number;
}

export interface UpdateCartItemDTO {
  quantity: number;
}

export interface CartSummaryTotals {
  subtotal: string;
  discountTotal: string;
  taxTotal: string;
  shippingEstimate: string;
  grandTotal: string;
  couponCode: string | null;
}
