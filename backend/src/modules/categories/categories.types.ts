import type { Category } from "@prisma/client";

export interface CategoryTreeNode extends Category {
  fullPath: string;
  depth: number;
  /** Active products in this category and all its subcategories, each counted once. */
  productCount: number;
  /** Admin tree only: every product, draft and archived included, counted the same way. */
  totalProductCount?: number;
  children: CategoryTreeNode[];
}

export interface CategoryBreadcrumb {
  id: string;
  name: string;
  slug: string;
  fullPath: string;
}

export interface ListCategoriesQuery {
  page?: number;
  limit?: number;
  search?: string;
  parentId?: string | null;
  isActive?: boolean;
}

export interface CreateCategoryDTO {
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

export interface UpdateCategoryDTO {
  name?: string;
  slug?: string;
  description?: string | null;
  image?: string | null;
  parentId?: string | null;
  isActive?: boolean;
  sortOrder?: number;
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
}

export interface ToggleCategoryStatusDTO {
  isActive: boolean;
}

export interface ReorderCategoryDTO {
  sortOrder: number;
  orderedSiblingIds?: string[];
}

export interface MoveCategoryDTO {
  parentId: string | null;
  sortOrder?: number;
}
