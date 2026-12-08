import { PaymentProvider } from "@prisma/client";
import { z } from "zod";

const indianMobileRegex = /^[6-9]\d{9}$/;
const indianPinRegex = /^[1-9][0-9]{5}$/;

const indianAddressSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  mobile: z
    .string()
    .trim()
    .regex(indianMobileRegex, "Enter a valid 10-digit Indian mobile number"),
  email: z.string().trim().email("Enter a valid email address"),
  houseNumber: z.string().trim().min(1, "House/Flat number is required").max(80),
  street: z.string().trim().min(2, "Street is required").max(160),
  area: z.string().trim().min(2, "Area/Locality is required").max(160),
  landmark: z.string().trim().max(160).optional(),
  city: z.string().trim().min(2, "City is required").max(100),
  state: z.string().trim().min(2, "State is required").max(100),
  pinCode: z
    .string()
    .trim()
    .regex(indianPinRegex, "Enter a valid 6-digit Indian PIN code"),
});

export const checkoutPreviewSchema = z.object({
  body: z.object({
    address: indianAddressSchema,
    couponCode: z.string().trim().max(50).optional(),
  }),
});

export const checkoutConfirmSchema = z.object({
  body: z.object({
    address: indianAddressSchema,
    billingAddress: indianAddressSchema.optional(),
    paymentMethod: z.nativeEnum(PaymentProvider),
    couponCode: z.string().trim().max(50).optional(),
    notes: z.string().trim().max(500).optional(),
    idempotencyKey: z.string().trim().min(8).max(120).optional(),
    checkoutExpiresAt: z.string().datetime().optional(),
  }),
});

export const pinServiceabilitySchema = z.object({
  params: z.object({
    pinCode: z
      .string()
      .trim()
      .regex(indianPinRegex, "Enter a valid 6-digit Indian PIN code"),
  }),
});
