import { z } from "zod";
import { imageUrlSchema } from "../../utils/imageUrl";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const listCategoriesSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    search: z.string().trim().optional(),
    parentId: z
      .union([z.string().uuid(), z.literal("null")])
      .optional()
      .transform((val) => (val === "null" ? null : val)),
    isActive: z
      .enum(["true", "false"])
      .optional()
      .transform((val) =>
        val === undefined ? undefined : val === "true"
      ),
  }),
});

export const categoryIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid category ID format"),
  }),
  query: z
    .object({
      reassignTo: z.string().uuid("Invalid target category ID").optional(),
    })
    .optional(),
});

export const categorySlugParamSchema = z.object({
  params: z.object({
    slug: z
      .string()
      .trim()
      .min(1)
      .regex(slugRegex, "Invalid category slug format"),
  }),
});

export const categoryProductsQuerySchema = z.object({
  params: z.object({
    slug: z
      .string()
      .trim()
      .min(1)
      .regex(slugRegex, "Invalid category slug format"),
  }),
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    search: z.string().trim().optional(),
  }),
});

export const createCategorySchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(120),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(140)
      .regex(slugRegex, "Slug must be lowercase alphanumeric with hyphens"),
    description: z.string().trim().max(2000).nullable().optional(),
    image: imageUrlSchema.nullable().optional(),
    parentId: z.string().uuid().nullable().optional(),
    isActive: z.boolean().optional(),
    sortOrder: z.number().int().min(0).optional(),
    metaTitle: z.string().trim().max(160).nullable().optional(),
    metaDescription: z.string().trim().max(320).nullable().optional(),
    metaKeywords: z.string().trim().max(320).nullable().optional(),
  }),
});

export const updateCategorySchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid category ID format"),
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
      description: z.string().trim().max(2000).nullable().optional(),
      image: imageUrlSchema.nullable().optional(),
      parentId: z.string().uuid().nullable().optional(),
      isActive: z.boolean().optional(),
      sortOrder: z.number().int().min(0).optional(),
      metaTitle: z.string().trim().max(160).nullable().optional(),
      metaDescription: z.string().trim().max(320).nullable().optional(),
      metaKeywords: z.string().trim().max(320).nullable().optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: "At least one field must be provided for update",
    }),
});

export const toggleCategoryStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid category ID format"),
  }),
  body: z.object({
    isActive: z.boolean(),
  }),
});

export const reorderCategorySchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid category ID format"),
  }),
  body: z.object({
    sortOrder: z.number().int().min(0),
    orderedSiblingIds: z.array(z.string().uuid()).optional(),
  }),
});

export const moveCategorySchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid category ID format"),
  }),
  body: z.object({
    parentId: z.string().uuid().nullable(),
    sortOrder: z.number().int().min(0).optional(),
  }),
});
