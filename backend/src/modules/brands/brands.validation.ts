import { z } from "zod";
import { imageUrlSchema } from "../../utils/imageUrl";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const listBrandsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    search: z.string().trim().optional(),
    isActive: z
      .enum(["true", "false"])
      .optional()
      .transform((val) =>
        val === undefined ? undefined : val === "true"
      ),
  }),
});

export const brandIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid brand ID format"),
  }),
});

export const brandSlugParamSchema = z.object({
  params: z.object({
    slug: z.string().trim().min(1).regex(slugRegex, "Invalid brand slug"),
  }),
});

export const createBrandSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(140)
      .regex(slugRegex, "Slug must be lowercase alphanumeric with hyphens"),
    logoUrl: imageUrlSchema.nullable().optional(),
    description: z.string().trim().max(2000).nullable().optional(),
    websiteUrl: z.string().url().nullable().optional(),
    isActive: z.boolean().optional(),
    metaTitle: z.string().trim().max(160).nullable().optional(),
    metaDescription: z.string().trim().max(320).nullable().optional(),
    metaKeywords: z.string().trim().max(320).nullable().optional(),
  }),
});

export const updateBrandSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid brand ID format"),
  }),
  body: z
    .object({
      name: z.string().trim().min(2).max(120).optional(),
      slug: z
        .string()
        .trim()
        .min(2)
        .max(140)
        .regex(slugRegex, "Slug must be lowercase alphanumeric with hyphens")
        .optional(),
      logoUrl: imageUrlSchema.nullable().optional(),
      description: z.string().trim().max(2000).nullable().optional(),
      websiteUrl: z.string().url().nullable().optional(),
      isActive: z.boolean().optional(),
      metaTitle: z.string().trim().max(160).nullable().optional(),
      metaDescription: z.string().trim().max(320).nullable().optional(),
      metaKeywords: z.string().trim().max(320).nullable().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided for update",
    }),
});

export const toggleBrandStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid brand ID format"),
  }),
  body: z.object({
    isActive: z.boolean(),
  }),
});
