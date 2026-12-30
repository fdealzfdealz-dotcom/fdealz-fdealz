import type { DocumentType, ProductStatus } from "@prisma/client";

export interface ProductDimensions {
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
  sizeChart?: string | null;
}

export interface ProductVariantInput {
  id?: string;
  /** Blank: next "-V" number of the product SKU. */
  sku?: string;
  name: string;
  price: number;
  compareAtPrice?: number | null;
  costPrice?: number | null;
  barcode?: string | null;
  isDefault?: boolean;
  isActive?: boolean;
  options?: Record<string, string | number | boolean>;
  initialStock?: number;
  reorderLevel?: number;
  warehouseLocation?: string;
}

export interface ProductImageInput {
  url: string;
  altText?: string | null;
  isPrimary?: boolean;
  sortOrder?: number;
}

export interface ProductSpecificationInput {
  groupName?: string;
  label: string;
  value: string;
  unit?: string | null;
  sortOrder?: number;
}

export interface ProductWarrantyInput {
  durationMonths: number;
  warrantyType: string;
  coverageDetails?: string | null;
  termsUrl?: string | null;
}

export interface ProductDocumentInput {
  title: string;
  documentType?: DocumentType;
  fileUrl: string;
  fileSizeBytes?: number | null;
  sortOrder?: number;
}

export interface ProductAttributeInput {
  attributeId: string;
  value: unknown;
}

export interface CreateProductDTO {
  name: string;
  slug: string;
  /** Blank: next number in the FDZ-001 series. */
  sku?: string;
  modelNumber?: string | null;
  partNumber?: string | null;
  shortDescription?: string | null;
  description?: string | null;
  highlights?: string[];
  brandId?: string | null;
  categoryIds: string[];
  primaryCategoryId?: string;
  basePrice: number;
  compareAtPrice?: number | null;
  discountPercent?: number | null;
  costPrice?: number | null;
  taxRate?: number;
  hsnCode?: string | null;
  status?: ProductStatus;
  isFeatured?: boolean;
  isTrending?: boolean;
  isNewArrival?: boolean;
  weightKg?: number | null;
  dimensions?: ProductDimensions | null;
  shippingInfo?: string | null;
  manufacturerImages?: Array<{ url: string; altText?: string | null }>;
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
  variants: ProductVariantInput[];
  images?: ProductImageInput[];
  /** In display order */
  videos?: Array<{ url: string }>;
  specifications?: ProductSpecificationInput[];
  warranty?: ProductWarrantyInput | null;
  documents?: ProductDocumentInput[];
  attributeValues?: ProductAttributeInput[];
  relatedProductIds?: string[];
  /** Buy minQuantity or more of a style, get discountPercent off each */
  quantityDiscounts?: Array<{ minQuantity: number; discountPercent: number }>;
}

export type UpdateProductDTO = Partial<CreateProductDTO>;

export type ProductSortOption =
  | "newest"
  | "featured"
  | "price_asc"
  | "price_desc"
  | "popularity"
  | "best_selling"
  | "rating";

export interface ListProductsQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: ProductStatus;
  brandId?: string;
  brandSlug?: string;
  categoryId?: string;
  categorySlug?: string;
  attributeCode?: string;
  attributeValue?: string;
  attributes?: Record<string, string[]>;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  stockStatus?: "in_stock" | "low_stock" | "out_of_stock";
  minDiscount?: number;
  maxDiscount?: number;
  startDate?: string;
  endDate?: string;
  minWarrantyMonths?: number;
  specLabel?: string;
  specValue?: string;
  isFeatured?: boolean;
  isTrending?: boolean;
  isNewArrival?: boolean;
  sort?: ProductSortOption;
}
