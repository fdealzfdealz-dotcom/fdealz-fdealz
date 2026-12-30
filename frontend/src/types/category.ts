export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  parentId: string | null;
  isActive: boolean;
  sortOrder: number;
  metaTitle: string | null;
  metaDescription: string | null;
  metaKeywords: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryTreeNode extends Category {
  fullPath: string;
  depth: number;
  /** Active products in this category and its subcategories. */
  productCount?: number;
  /** Admin tree only: every product, draft and archived included. */
  totalProductCount?: number;
  children: CategoryTreeNode[];
}

export interface CategoryBreadcrumb {
  id: string;
  name: string;
  slug: string;
  fullPath: string;
}

export interface CategoryPayload {
  name: string;
  slug: string;
  description?: string | null;
  image?: string | null;
  parentId?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
}

export interface CategoryProductSummary {
  id: string;
  name: string;
  slug: string;
  sku: string;
  shortDescription: string | null;
  basePrice: string;
  compareAtPrice: string | null;
  brand: { id: string; name: string; slug: string } | null;
  images: Array<{ id: string; url: string; altText: string | null; isPrimary: boolean }>;
}
