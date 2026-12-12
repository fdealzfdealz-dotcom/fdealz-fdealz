import type {
  ApiResponse,
  AttributePayload,
  CategoryAttribute,
} from "@/types";
import { apiRequest } from "./apiClient";

export const attributeService = {
  listAdmin(params?: { search?: string; categoryId?: string }) {
    const query = new URLSearchParams({ limit: "100" });
    if (params?.search) query.set("search", params.search);
    if (params?.categoryId) query.set("categoryId", params.categoryId);
    const qs = query.toString();
    return apiRequest<
      ApiResponse<{
        items: CategoryAttribute[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
      }>
    >(`/admin/attributes${qs ? `?${qs}` : ""}`);
  },

  getByCategories(categoryIds: string[]) {
    return apiRequest<ApiResponse<CategoryAttribute[]>>(
      "/admin/attributes/by-categories",
      {
        method: "POST",
        body: JSON.stringify({ categoryIds }),
      }
    );
  },

  getCustomerFiltersBySlug(slug: string) {
    return apiRequest<
      ApiResponse<{
        category: { id: string; name: string; slug: string };
        filters: CategoryAttribute[];
      }>
    >(`/categories/${encodeURIComponent(slug)}/filters`);
  },

  create(payload: AttributePayload) {
    return apiRequest<ApiResponse<CategoryAttribute>>("/admin/attributes", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<AttributePayload>) {
    return apiRequest<ApiResponse<CategoryAttribute>>(
      `/admin/attributes/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(payload),
      }
    );
  },

  remove(id: string) {
    return apiRequest<ApiResponse<unknown>>(`/admin/attributes/${id}`, {
      method: "DELETE",
    });
  },
};
