export interface ManufacturerImage {
  url: string;
  altText?: string | null;
}

export type ProductStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";

export interface ProductVariant {
  id: string;
  sku: string;
  name: string;
  price: string;
  compareAtPrice: string | null;
  isDefault: boolean;
  isActive: boolean;
  options: Record<string, string | number | boolean> | null;
  inventory: {
    quantityOnHand: number;
    quantityReserved: number;
    reorderLevel?: number;
  } | null;
}

export interface ProductImage {
  id: string;
  url: string;
  altText: string | null;
  isPrimary: boolean;
  sortOrder: number;
}

export interface ProductDetail {
  id: string;
  name: string;
  slug: string;
  sku: string;
  modelNumber: string | null;
  partNumber: string | null;
  shortDescription: string | null;
  description: string | null;
  highlights: string[] | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
  basePrice: string;
  compareAtPrice: string | null;
  discountPercent: string | null;
  costPrice?: string | null;
  taxRate: string;
  hsnCode: string | null;
  status: ProductStatus;
  isFeatured: boolean;
  /** Hand-picked for the home page "Trending Products" section. */
  isTrending?: boolean;
  /** Hand-picked for the home page "New Arrivals" section. */
  isNewArrival?: boolean;
  weightKg: string | null;
  dimensions?: {
    lengthCm?: number;
    widthCm?: number;
    heightCm?: number;
    sizeChart?: string | null;
  } | null;
  shippingInfo: string | null;
  /** Large photos for the "From the manufacturer" section, like Amazon's A+ content. */
  manufacturerImages?: ManufacturerImage[] | null;
  brand: { id: string; name: string; slug: string } | null;
  categories: Array<{
    categoryId: string;
    isPrimary: boolean;
    category: { id: string; name: string; slug: string };
  }>;
  images: ProductImage[];
  videos?: Array<{ id: string; url: string }>;
  variants: ProductVariant[];
  specifications: Array<{
    id: string;
    groupName: string;
    label: string;
    value: string;
    unit: string | null;
  }>;
  warranty: {
    durationMonths: number;
    warrantyType: string;
    coverageDetails: string | null;
  } | null;
  documents: Array<{
    id: string;
    title: string;
    documentType: string;
    fileUrl: string;
  }>;
  attributeValues: Array<{
    attributeId: string;
    textValue: string | null;
    numberValue: string | null;
    booleanValue: boolean | null;
    jsonValue: unknown;
    option: { value: string } | null;
  }>;
  /** Buy minQuantity or more of a style, get discountPercent off each */
  quantityDiscounts?: Array<{ minQuantity: number; discountPercent: string | number }>;
  relatedProducts?: Array<{
    id: string;
    relatedProductId: string;
    sortOrder: number;
    relatedProduct: {
      id: string;
      name: string;
      slug: string;
      sku: string;
      basePrice: string;
      compareAtPrice: string | null;
      status: ProductStatus;
      images: Array<{ url: string }>;
    };
  }>;
}

export interface CreateProductPayload {
  name: string;
  slug: string;
  /** Leave out: the server gives the next FDZ-001 number. */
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
  dimensions?: {
    lengthCm?: number;
    widthCm?: number;
    heightCm?: number;
    sizeChart?: string | null;
  } | null;
  shippingInfo?: string | null;
  manufacturerImages?: ManufacturerImage[];
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
  variants: Array<{
    id?: string;
    /** Leave out: the server gives the next "-V" number. */
    sku?: string;
    name: string;
    price: number;
    compareAtPrice?: number | null;
    costPrice?: number | null;
    isDefault?: boolean;
    initialStock: number;
    reorderLevel?: number;
    options?: Record<string, string>;
  }>;
  images?: Array<{ url: string; altText?: string; isPrimary?: boolean }>;
  videos?: Array<{ url: string }>;
  specifications?: Array<{
    groupName?: string;
    label: string;
    value: string;
    unit?: string | null;
    sortOrder?: number;
  }>;
  warranty?: {
    durationMonths: number;
    warrantyType: string;
    coverageDetails?: string | null;
  } | null;
  attributeValues?: Array<{ attributeId: string; value: unknown }>;
  relatedProductIds?: string[];
  quantityDiscounts?: Array<{ minQuantity: number; discountPercent: number }>;
}
