export interface ListBrandsQuery {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: boolean;
}

export interface CreateBrandDTO {
  name: string;
  slug: string;
  logoUrl?: string | null;
  description?: string | null;
  websiteUrl?: string | null;
  isActive?: boolean;
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
}

export interface UpdateBrandDTO {
  name?: string;
  slug?: string;
  logoUrl?: string | null;
  description?: string | null;
  websiteUrl?: string | null;
  isActive?: boolean;
  metaTitle?: string | null;
  metaDescription?: string | null;
  metaKeywords?: string | null;
}
