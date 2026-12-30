import { DiscountType } from "@prisma/client";
import { z } from "zod";
import { imageUrlSchema } from "../../utils/imageUrl";

const idParams = z.object({ id: z.string().uuid("Invalid ID format") });

/** Accepts "2027-01-31" or a full ISO timestamp. */
const dateSchema = z.coerce.date();

/** Empty form fields clear the stored value. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((v) => (v === "" ? null : v), schema.nullable().optional());

const hasFields = [
  (data: object) => Object.keys(data).length > 0,
  { message: "At least one field must be provided for update" },
] as const;

const couponRulesSchema = z
  .object({
    firstOrderOnly: z.boolean().optional(),
    productIds: z.array(z.string().uuid()).optional(),
    categoryIds: z.array(z.string().uuid()).optional(),
    customerIds: z.array(z.string().uuid()).optional(),
    isAutomatic: z.boolean().optional(),
    buyX: z.coerce.number().int().min(0).optional(),
    getY: z.coerce.number().int().min(0).optional(),
    isArchived: z.boolean().optional(),
  })
  .optional();

const couponBody = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(50)
    .transform((v) => v.toUpperCase()),
  description: optional(z.string().trim().max(300)),
  discountType: z.nativeEnum(DiscountType),
  discountValue: z.coerce.number().nonnegative(),
  minOrderAmount: optional(z.coerce.number().nonnegative()),
  maxDiscountAmount: optional(z.coerce.number().nonnegative()),
  usageLimit: optional(z.coerce.number().int().positive()),
  usageLimitPerUser: optional(z.coerce.number().int().positive()),
  startsAt: dateSchema,
  expiresAt: dateSchema,
  isActive: z.boolean().optional(),
  isPublic: z.boolean().optional(),
  rules: couponRulesSchema,
});

export const createCouponSchema = z.object({ body: couponBody });
export const updateCouponSchema = z.object({
  params: idParams,
  body: couponBody.partial().refine(...hasFields),
});

const bannerBody = z.object({
  title: z.string().trim().min(1).max(191),
  subtitle: optional(z.string().trim().max(500)),
  imageUrl: imageUrlSchema,
  mobileImageUrl: optional(imageUrlSchema),
  linkUrl: optional(
    z
      .string()
      .trim()
      .max(2000)
      .refine((v) => /^\/(?!\/)/.test(v) || /^https?:\/\//i.test(v), {
        message: "Must be an http(s) URL or a store path such as /products",
      })
  ),
  placement: z.enum(["HOME_HERO", "PROMO"]).optional(),
  sortOrder: z.coerce.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
  startsAt: optional(dateSchema),
  endsAt: optional(dateSchema),
});

export const createBannerSchema = z.object({ body: bannerBody });
export const updateBannerSchema = z.object({
  params: idParams,
  body: bannerBody.partial().refine(...hasFields),
});

const cmsPageBody = z.object({
  title: z.string().trim().min(1).max(191),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(191)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must be lowercase alphanumeric with hyphens"
    ),
  content: z.string().trim().min(1).max(200_000),
  excerpt: optional(z.string().trim().max(500)),
  isPublished: z.boolean().optional(),
  metaTitle: optional(z.string().trim().max(160)),
  metaDescription: optional(z.string().trim().max(320)),
});

export const createCmsPageSchema = z.object({ body: cmsPageBody });
export const updateCmsPageSchema = z.object({
  params: idParams,
  body: cmsPageBody.partial().refine(...hasFields),
});

export const upsertSettingSchema = z.object({
  body: z.object({
    key: z.string().trim().min(1).max(100),
    value: z.json(),
    group: z.string().trim().min(1).max(50).optional(),
    description: z.string().trim().max(191).optional(),
  }),
});
