import type {
  ApiResponse,
  Category,
  CategoryBreadcrumb,
  CategoryPayload,
  CategoryProductSummary,
  CategoryTreeNode,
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

const TREE_CACHE_MS = 60_000;
let cachedTree: {
  at: number;
  request: Promise<ApiResponse<CategoryTreeNode[]>>;
} | null = null;

/** Admin write: the next storefront read must fetch the tree again. */
function writeCategory<T>(path: string, options: RequestInit): Promise<T> {
  return apiRequest<T>(path, options).finally(() => {
    cachedTree = null;
  });
}

export const categoryService = {
  // Customer endpoints
  /** The header and the page body both need the tree, so they share one request. */
  getCustomerTree() {
    if (!cachedTree || Date.now() - cachedTree.at > TREE_CACHE_MS) {
      const request = apiRequest<ApiResponse<CategoryTreeNode[]>>(
        "/categories/tree"
      );
      const entry = { at: Date.now(), request };
      cachedTree = entry;
      // Never keep a failure, so the next caller retries
      request.catch(() => {
        if (cachedTree === entry) cachedTree = null;
      });
    }
    return cachedTree.request;
  },

  getBySlug(slug: string) {
    return apiRequest<
      ApiResponse<{
        category: Category;
        breadcrumbs: CategoryBreadcrumb[];
        children: Category[];
      }>
    >(`/categories/${encodeURIComponent(slug)}`);
  },

  getChildrenBySlug(slug: string) {
    return apiRequest<ApiResponse<Category[]>>(
      `/categories/${encodeURIComponent(slug)}/children`
    );
  },

  getProductsBySlug(slug: string, page = 1, limit = 20, search?: string) {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(limit),
    });
    if (search) params.set("search", search);
    return apiRequest<
      ApiResponse<{
        category: Category;
        items: CategoryProductSummary[];
        pagination: {
          page: number;
          limit: number;
          total: number;
          totalPages: number;
        };
      }>
    >(`/categories/${encodeURIComponent(slug)}/products?${params.toString()}`);
  },

  // Admin endpoints
  getAdminTree() {
    return apiRequest<ApiResponse<CategoryTreeNode[]>>(
      "/admin/categories/tree"
    );
  },

  listAdmin(params?: {
    page?: number;
    limit?: number;
    search?: string;
    isActive?: boolean;
  }) {
    const query = new URLSearchParams();
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    if (params?.search) query.set("search", params.search);
    if (params?.isActive !== undefined) {
      query.set("isActive", String(params.isActive));
    }
    const qs = query.toString();
    return apiRequest<
      ApiResponse<{
        items: Category[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
      }>
    >(`/admin/categories${qs ? `?${qs}` : ""}`);
  },

  create(payload: CategoryPayload) {
    return writeCategory<ApiResponse<Category>>("/admin/categories", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<CategoryPayload>) {
    return writeCategory<ApiResponse<Category>>(`/admin/categories/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  toggleStatus(id: string, isActive: boolean) {
    return writeCategory<ApiResponse<Category>>(`/admin/categories/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
  },

  reorder(id: string, sortOrder: number, orderedSiblingIds?: string[]) {
    return writeCategory<ApiResponse<Category>>(`/admin/categories/${id}/reorder`, {
      method: "PATCH",
      body: JSON.stringify({ sortOrder, orderedSiblingIds }),
    });
  },

  move(id: string, parentId: string | null, sortOrder?: number) {
    return writeCategory<ApiResponse<Category>>(`/admin/categories/${id}/move`, {
      method: "PATCH",
      body: JSON.stringify({ parentId, sortOrder }),
    });
  },

  remove(id: string, reassignTo?: string) {
    const qs = reassignTo ? `?reassignTo=${encodeURIComponent(reassignTo)}` : "";
    return writeCategory<ApiResponse<Category>>(`/admin/categories/${id}${qs}`, {
      method: "DELETE",
    });
  },

  async uploadImage(file: File): Promise<{ url: string; publicId: string }> {
    const formData = new FormData();
    formData.append("image", file);
    const csrf = getCsrfCookie();

    const response = await fetch(
      `${env.apiBaseUrl}/admin/categories/upload-image`,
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
