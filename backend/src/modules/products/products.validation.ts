import { DocumentType, ProductStatus } from "@prisma/client";
import { z } from "zod";
import { videoUrlSchema } from "../../utils/videoUrl";

const slugRegex = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const variantSchema = z.object({
  id: z.string().uuid().optional(),
  // Blank: the server gives the next "-V" number of the product SKU
  sku: z.string().trim().min(2).max(100).optional(),
  name: z.string().trim().min(1).max(160),
  price: z.coerce.number().nonnegative(),
  compareAtPrice: z.coerce.number().nonnegative().nullable().optional(),
  costPrice: z.coerce.number().nonnegative().nullable().optional(),
  barcode: z.string().trim().max(80).nullable().optional(),
  isDefault: z.boolean().optional(),
  isActive: z.boolean().optional(),
  options: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
  initialStock: z.coerce.number().int().min(0).optional(),
  reorderLevel: z.coerce.number().int().min(0).optional(),
  warehouseLocation: z.string().trim().max(80).optional(),
});

const imageSchema = z.object({
  url: z
    .string()
    .trim()
    .min(1)
    .refine((v) => v.startsWith("/") || /^https?:\/\//i.test(v), {
      message: "Must be an http(s) URL or a relative /images/... path",
    }),
  altText: z.string().trim().max(200).nullable().optional(),
  isPrimary: z.boolean().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

const specificationSchema = z.object({
  groupName: z.string().trim().max(100).optional(),
  label: z.string().trim().min(1).max(120),
  value: z.string().trim().min(1).max(300),
  unit: z.string().trim().max(30).nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

const warrantySchema = z.object({
  durationMonths: z.coerce.number().int().min(0),
  warrantyType: z.string().trim().min(1).max(120),
  coverageDetails: z.string().trim().max(2000).nullable().optional(),
  termsUrl: z.string().url().nullable().optional(),
});

const documentSchema = z.object({
  title: z.string().trim().min(1).max(160),
  documentType: z.nativeEnum(DocumentType).optional(),
  fileUrl: z.string().url(),
  fileSizeBytes: z.coerce.number().int().positive().nullable().optional(),
  sortOrder: z.number().int().min(0).optional(),
});

const attributeValueSchema = z.object({
  attributeId: z.string().uuid(),
  value: z.unknown(),
});

export const listProductsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().positive().max(100).optional(),
    search: z.string().trim().optional(),
    status: z.nativeEnum(ProductStatus).optional(),
    brandId: z.string().uuid().optional(),
    brandSlug: z.string().trim().optional(),
    categoryId: z.string().uuid().optional(),
    categorySlug: z.string().trim().optional(),
    attributeCode: z.string().trim().optional(),
    attributeValue: z.string().trim().optional(),
    attributes: z
      .string()
      .optional()
      .transform((val) => {
        if (!val) return undefined;
        try {
          return JSON.parse(val) as Record<string, string[]>;
        } catch {
          return undefined;
        }
      }),
    minPrice: z.coerce.number().nonnegative().optional(),
    maxPrice: z.coerce.number().nonnegative().optional(),
    inStock: z
      .enum(["true", "false"])
      .optional()
      .transform((val) => (val === undefined ? undefined : val === "true")),
    stockStatus: z.enum(["in_stock", "low_stock", "out_of_stock"]).optional(),
    minDiscount: z.coerce.number().min(0).max(100).optional(),
    maxDiscount: z.coerce.number().min(0).max(100).optional(),
    startDate: z.string().trim().optional(),
    endDate: z.string().trim().optional(),
    minWarrantyMonths: z.coerce.number().int().min(0).optional(),
    specLabel: z.string().trim().optional(),
    specValue: z.string().trim().optional(),
    isFeatured: z
      .enum(["true", "false"])
      .optional()
      .transform((val) => (val === undefined ? undefined : val === "true")),
    isTrending: z
      .enum(["true", "false"])
      .optional()
      .transform((val) => (val === undefined ? undefined : val === "true")),
    isNewArrival: z
      .enum(["true", "false"])
      .optional()
      .transform((val) => (val === undefined ? undefined : val === "true")),
    sort: z
      .enum([
        "newest",
        "featured",
        "price_asc",
        "price_desc",
        "popularity",
        "best_selling",
        "rating",
      ])
      .optional(),
  }),
});

export const compareProductsSchema = z.object({
  query: z.object({
    ids: z
      .string()
      .min(1, "Provide comma-separated product IDs")
      .transform((val) =>
        val
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
          .slice(0, 4)
      ),
  }),
});

export const productIdParamSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid product ID format"),
  }),
});

export const productSlugParamSchema = z.object({
  params: z.object({
    slug: z.string().trim().min(1).regex(slugRegex, "Invalid product slug"),
  }),
});

export const createProductSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2).max(191),
    slug: z
      .string()
      .trim()
      .min(2)
      .max(191)
      .regex(slugRegex, "Slug must be lowercase alphanumeric with hyphens"),
    // Blank: the server gives the next number in the FDZ-001 series
    sku: z.string().trim().min(2).max(100).optional(),
    modelNumber: z.string().trim().max(100).nullable().optional(),
    partNumber: z.string().trim().max(100).nullable().optional(),
    shortDescription: z.string().trim().max(500).nullable().optional(),
    description: z.string().trim().max(10000).nullable().optional(),
    highlights: z.array(z.string().trim().min(1)).optional(),
    brandId: z.string().uuid().nullable().optional(),
    categoryIds: z.array(z.string().uuid()).min(1, "Select at least one category"),
    primaryCategoryId: z.string().uuid().optional(),
    basePrice: z.coerce.number().nonnegative(),
    compareAtPrice: z.coerce.number().nonnegative().nullable().optional(),
    discountPercent: z.coerce.number().min(0).max(100).nullable().optional(),
    costPrice: z.coerce.number().nonnegative().nullable().optional(),
    taxRate: z.coerce.number().min(0).max(100).optional(),
    hsnCode: z.string().trim().max(30).nullable().optional(),
    status: z.nativeEnum(ProductStatus).optional(),
    isFeatured: z.boolean().optional(),
    isTrending: z.boolean().optional(),
    isNewArrival: z.boolean().optional(),
    weightKg: z.coerce.number().nonnegative().nullable().optional(),
    dimensions: z
      .object({
        lengthCm: z.coerce.number().nonnegative().optional(),
        widthCm: z.coerce.number().nonnegative().optional(),
        heightCm: z.coerce.number().nonnegative().optional(),
      })
      .nullable()
      .optional(),
    shippingInfo: z.string().trim().max(1000).nullable().optional(),
    /** "From the manufacturer" photos at the bottom of the product page */
    manufacturerImages: z
      .array(
        z.object({
          url: z.string().trim().min(1).max(2000),
          altText: z.string().trim().max(300).nullable().optional(),
        })
      )
      .max(15)
      .optional(),
    metaTitle: z.string().trim().max(160).nullable().optional(),
    metaDescription: z.string().trim().max(320).nullable().optional(),
    metaKeywords: z.string().trim().max(320).nullable().optional(),
    variants: z.array(variantSchema).min(1, "At least one sellable variant is required"),
    images: z.array(imageSchema).optional(),
    videos: z.array(z.object({ url: videoUrlSchema })).max(5).optional(),
    specifications: z.array(specificationSchema).optional(),
    warranty: warrantySchema.nullable().optional(),
    documents: z.array(documentSchema).optional(),
    attributeValues: z.array(attributeValueSchema).optional(),
    relatedProductIds: z.array(z.string().uuid()).max(20).optional(),
    /** Buy minQuantity or more of a style, get discountPercent off each */
    quantityDiscounts: z
      .array(
        z.object({
          minQuantity: z.coerce.number().int().min(2, "Minimum quantity must be at least 2").max(100000),
          discountPercent: z.coerce
            .number()
            .gt(0, "Discount must be more than 0%")
            .max(90, "Discount can be at most 90%"),
        })
      )
      .max(10)
      .refine(
        (tiers) => new Set(tiers.map((t) => t.minQuantity)).size === tiers.length,
        { message: "Each quantity discount needs a different minimum quantity" }
      )
      .optional(),
  }),
});

export const updateProductSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid product ID format"),
  }),
  body: createProductSchema.shape.body.partial().refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided for update" }
  ),
});

export const updateProductStatusSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid product ID format"),
  }),
  body: z.object({
    status: z.nativeEnum(ProductStatus),
  }),
});

export const reorderImagesSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid product ID format"),
  }),
  body: z.object({
    orderedImageIds: z.array(z.string().uuid()).min(1),
  }),
});

export const deleteImageParamsSchema = z.object({
  params: z.object({
    id: z.string().uuid("Invalid product ID format"),
    imageId: z.string().uuid("Invalid image ID format"),
  }),
});

export const bulkImportProductsSchema = z.object({
  body: z.object({
    products: z.array(createProductSchema.shape.body).min(1).max(200),
  }),
});

export const bulkUpdateProductsSchema = z.object({
  body: z.object({
    productIds: z.array(z.string().uuid()).min(1).max(200),
    status: z.nativeEnum(ProductStatus).optional(),
    basePrice: z.coerce.number().nonnegative().optional(),
    compareAtPrice: z.coerce.number().nonnegative().nullable().optional(),
    discountPercent: z.coerce.number().min(0).max(100).nullable().optional(),
    stockQuantity: z.coerce.number().int().min(0).optional(),
    reorderLevel: z.coerce.number().int().min(0).optional(),
  }),
});
