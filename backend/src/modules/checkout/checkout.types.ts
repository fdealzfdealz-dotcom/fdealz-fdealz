import type { PaymentProvider } from "@prisma/client";

export interface IndianAddressInput {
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

export interface CheckoutPreviewDTO {
  address: IndianAddressInput;
  couponCode?: string;
}

export interface CheckoutConfirmDTO {
  address: IndianAddressInput;
  billingAddress?: IndianAddressInput;
  paymentMethod: PaymentProvider;
  couponCode?: string;
  notes?: string;
  idempotencyKey: string;
  checkoutExpiresAt?: string;
}
