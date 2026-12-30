import type {
  ApiResponse,
  CreateProductPayload,
  ProductDetail,
  ProductStatus,
} from "@/types";
import { env } from "@/utils";
import { ApiClientError, apiRequest } from "./apiClient";

function getCsrfCookie(): string | undefined {
  if (typeof document === "undefined") return undefined;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith("csrf_token="));
  return match ? decodeURIComponent(match.split("=")[1]) : undefined;
}

export interface ProductReview {
  id: string;
  rating: number;
  title: string | null;
  comment: string | null;
  isVerifiedPurchase: boolean;
  createdAt: string;
  user: { firstName: string | null };
}

export const productService = {

  listPublic(params?: {
    page?: number;
    limit?: number;
    search?: string;
    categorySlug?: string;
    brandSlug?: string;
    attributeCode?: string;
    attributeValue?: string;
    attributes?: Record<string, string[]>;
    minPrice?: number;
    maxPrice?: number;
    inStock?: boolean;
    minDiscount?: number;
    minWarrantyMonths?: number;
    isFeatured?: boolean;
    isTrending?: boolean;
    isNewArrival?: boolean;
    sort?:
      | "newest"
      | "featured"
      | "price_asc"
      | "price_desc"
      | "popularity"
      | "best_selling"
      | "rating";
  }) {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.search) query.set("search", params.search);
    if (params?.categorySlug) query.set("categorySlug", params.categorySlug);
    if (params?.brandSlug) query.set("brandSlug", params.brandSlug);
    if (params?.attributeCode) query.set("attributeCode", params.attributeCode);
    if (params?.attributeValue) query.set("attributeValue", params.attributeValue);
    if (params?.attributes && Object.keys(params.attributes).length > 0) {
      query.set("attributes", JSON.stringify(params.attributes));
    }
    if (params?.minPrice !== undefined) query.set("minPrice", String(params.minPrice));
    if (params?.maxPrice !== undefined) query.set("maxPrice", String(params.maxPrice));
    if (params?.inStock !== undefined) query.set("inStock", String(params.inStock));
    if (params?.minDiscount !== undefined) {
      query.set("minDiscount", String(params.minDiscount));
    }
    if (params?.minWarrantyMonths !== undefined) {
      query.set("minWarrantyMonths", String(params.minWarrantyMonths));
    }
    if (params?.isFeatured !== undefined) query.set("isFeatured", String(params.isFeatured));
    if (params?.isTrending !== undefined) query.set("isTrending", String(params.isTrending));
    if (params?.isNewArrival !== undefined) query.set("isNewArrival", String(params.isNewArrival));
    if (params?.sort) query.set("sort", params.sort);
    const qs = query.toString();
    return apiRequest<
      ApiResponse<{
        items: ProductDetail[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
      }>
    >(`/products${qs ? `?${qs}` : ""}`);
  },

  compare(ids: string[]) {
    return apiRequest<
      ApiResponse<
        Array<{
          id: string;
          name: string;
          slug: string;
          sku: string;
          modelNumber: string | null;
          brand: { id: string; name: string } | null;
          basePrice: string;
          compareAtPrice: string | null;
          discountPercent: string | null;
          availability: { inStock: boolean; totalStock: number };
          warranty: { durationMonths: number; warrantyType: string } | null;
          image: string | null;
          specifications: Array<{ label: string; value: string; unit: string | null }>;
          comparableAttributes: Array<{
            attribute: { name: string; code: string; unit: string | null };
            textValue: string | null;
            numberValue: string | null;
            booleanValue: boolean | null;
            option: { label: string } | null;
          }>;
        }>
      >
    >(`/products/compare?ids=${encodeURIComponent(ids.join(","))}`);
  },

  getFeatured(limit = 8) {
    return apiRequest<ApiResponse<ProductDetail[]>>(
      `/products/featured?limit=${limit}`
    );
  },

  getBySlug(slug: string) {
    return apiRequest<ApiResponse<ProductDetail>>(
      `/products/${encodeURIComponent(slug)}`
    );
  },

  getReviews(slug: string) {
    return apiRequest<ApiResponse<ProductReview[]>>(
      `/products/${encodeURIComponent(slug)}/reviews`
    );
  },

  getRelated(slug: string) {
    return apiRequest<ApiResponse<ProductDetail[]>>(
      `/products/${encodeURIComponent(slug)}/related`
    );
  },

  listAdmin(params?: {
    search?: string;
    status?: ProductStatus;
    categoryId?: string;
    brandId?: string;
    /** Products in this category or any of its subcategories */
    categorySlug?: string;
    minPrice?: number;
    maxPrice?: number;
    stockStatus?: "in_stock" | "low_stock" | "out_of_stock";
    minDiscount?: number;
    maxDiscount?: number;
    startDate?: string;
    endDate?: string;
    isFeatured?: boolean;
    isTrending?: boolean;
    isNewArrival?: boolean;
    sort?: "newest" | "featured" | "price_asc" | "price_desc";
    page?: number;
    limit?: number;
  }) {
    const query = new URLSearchParams({
      limit: String(params?.limit ?? 50),
      page: String(params?.page ?? 1),
    });
    if (params?.search) query.set("search", params.search);
    if (params?.status) query.set("status", params.status);
    if (params?.categoryId) query.set("categoryId", params.categoryId);
    if (params?.brandId) query.set("brandId", params.brandId);
    if (params?.categorySlug) query.set("categorySlug", params.categorySlug);
    if (params?.minPrice !== undefined) query.set("minPrice", String(params.minPrice));
    if (params?.maxPrice !== undefined) query.set("maxPrice", String(params.maxPrice));
    if (params?.stockStatus) query.set("stockStatus", params.stockStatus);
    if (params?.minDiscount !== undefined) query.set("minDiscount", String(params.minDiscount));
    if (params?.maxDiscount !== undefined) query.set("maxDiscount", String(params.maxDiscount));
    if (params?.startDate) query.set("startDate", params.startDate);
    if (params?.endDate) query.set("endDate", params.endDate);
    if (params?.isFeatured !== undefined) {
      query.set("isFeatured", String(params.isFeatured));
    }
    if (params?.isTrending !== undefined) {
      query.set("isTrending", String(params.isTrending));
    }
    if (params?.isNewArrival !== undefined) {
      query.set("isNewArrival", String(params.isNewArrival));
    }
    if (params?.sort) query.set("sort", params.sort);
    const qs = query.toString();
    return apiRequest<
      ApiResponse<{
        items: ProductDetail[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
      }>
    >(`/admin/products${qs ? `?${qs}` : ""}`);
  },

  create(payload: CreateProductPayload) {
    return apiRequest<ApiResponse<ProductDetail>>("/admin/products", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<CreateProductPayload>) {
    return apiRequest<ApiResponse<ProductDetail>>(`/admin/products/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  /** Whether a SKU is free; productId leaves out that product's own SKUs. */
  checkSku(sku: string, productId?: string) {
    const query = new URLSearchParams({ sku });
    if (productId) query.set("productId", productId);
    return apiRequest<
      ApiResponse<{
        available: boolean;
        usedBy?: { id: string; name: string; kind: "product" | "style" };
      }>
    >(`/admin/products/sku-check?${query.toString()}`);
  },

  /** The next free SKU for each prefix, e.g. LED -> LED-008. */
  getNextSkus() {
    return apiRequest<ApiResponse<Array<{ prefix: string; sku: string }>>>(
      "/admin/products/next-skus"
    );
  },

  duplicate(id: string) {
    return apiRequest<ApiResponse<ProductDetail>>(
      `/admin/products/${id}/duplicate`,
      { method: "POST" }
    );
  },

  bulkUpdate(payload: {
    productIds: string[];
    status?: ProductStatus;
    basePrice?: number;
    compareAtPrice?: number | null;
    discountPercent?: number | null;
    stockQuantity?: number;
    reorderLevel?: number;
  }) {
    return apiRequest<ApiResponse<{ updatedCount: number }>>(
      "/admin/products/bulk-update",
      {
        method: "POST",
        body: JSON.stringify(payload),
      }
    );
  },

  bulkImport(products: CreateProductPayload[]) {
    return apiRequest<
      ApiResponse<{
        importedCount: number;
        failedCount: number;
        created: Array<{ id: string; sku: string; slug: string }>;
        errors: Array<{ index: number; sku: string; message: string }>;
      }>
    >("/admin/products/bulk-import", {
      method: "POST",
      body: JSON.stringify({ products }),
    });
  },

  remove(id: string) {
    return apiRequest<ApiResponse<unknown>>(`/admin/products/${id}`, {
      method: "DELETE",
    });
  },

  updateStatus(id: string, status: ProductStatus) {
    return apiRequest<ApiResponse<ProductDetail>>(
      `/admin/products/${id}/status`,
      {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }
    );
  },

  bulkExport() {
    return apiRequest<ApiResponse<unknown[]>>("/admin/products/bulk-export");
  },

  /** Uses XMLHttpRequest because fetch cannot report upload progress. */
  uploadVideo(
    file: File,
    onProgress: (percent: number) => void
  ): Promise<{ url: string; publicId: string }> {
    return new Promise((resolve, reject) => {
      const formData = new FormData();
      formData.append("video", file);
      const xhr = new XMLHttpRequest();
      xhr.open("POST", `${env.apiBaseUrl}/admin/products/upload-video`);
      xhr.withCredentials = true;
      xhr.responseType = "json";
      const csrf = getCsrfCookie();
      if (csrf) xhr.setRequestHeader("X-CSRF-Token", csrf);
      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          onProgress(Math.round((e.loaded / e.total) * 100));
        }
      };
      xhr.onload = () => {
        const payload = xhr.response as ApiResponse<{
          url: string;
          publicId: string;
        }> | null;
        if (xhr.status >= 200 && xhr.status < 300 && payload?.data) {
          resolve(payload.data);
          return;
        }
        reject(
          new ApiClientError(
            payload?.message ??
              (xhr.status === 413
                ? "The video is too large for the server."
                : "Video upload failed"),
            xhr.status
          )
        );
      };
      xhr.onerror = () =>
        reject(
          new ApiClientError("Video upload failed. Check your connection.", 0)
        );
      xhr.send(formData);
    });
  },

  async uploadImage(file: File): Promise<{ url: string; publicId: string }> {
    const formData = new FormData();
    formData.append("image", file);
    const csrf = getCsrfCookie();

    const response = await fetch(
      `${env.apiBaseUrl}/admin/products/upload-image`,
      {
        method: "POST",
        credentials: "include",
        headers: csrf ? { "X-CSRF-Token": csrf } : undefined,
        body: formData,
      }
    );

    const payload = (await response.json().catch(() => null)) as ApiResponse<{
      url: string;
      publicId: string;
    }> | null;

    if (!response.ok || !payload?.data) {
      throw new ApiClientError(
        payload?.message ?? "Image upload failed",
        response.status,
        payload?.errors ?? []
      );
    }

    return payload.data;
  },
};
