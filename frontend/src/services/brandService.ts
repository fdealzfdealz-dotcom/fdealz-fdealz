import type { ApiResponse, Brand, BrandPayload } from "@/types";
import { apiRequest } from "./apiClient";

export const brandService = {
  listPublic(limit = 12) {
    return apiRequest<
      ApiResponse<{
        items: Brand[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
      }>
    >(`/brands?limit=${limit}`);
  },

  listAdmin(params?: { search?: string; isActive?: boolean; page?: number; limit?: number }) {
    const query = new URLSearchParams();
    if (params?.search) query.set("search", params.search);
    if (params?.isActive !== undefined) query.set("isActive", String(params.isActive));
    if (params?.page) query.set("page", String(params.page));
    if (params?.limit) query.set("limit", String(params.limit));
    const qs = query.toString();
    return apiRequest<
      ApiResponse<{
        items: Brand[];
        pagination: { page: number; limit: number; total: number; totalPages: number };
      }>
    >(`/admin/brands${qs ? `?${qs}` : ""}`);
  },

  create(payload: BrandPayload) {
    return apiRequest<ApiResponse<Brand>>("/admin/brands", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  update(id: string, payload: Partial<BrandPayload>) {
    return apiRequest<ApiResponse<Brand>>(`/admin/brands/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },

  toggleStatus(id: string, isActive: boolean) {
    return apiRequest<ApiResponse<Brand>>(`/admin/brands/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ isActive }),
    });
  },

  remove(id: string) {
    return apiRequest<ApiResponse<Brand>>(`/admin/brands/${id}`, {
      method: "DELETE",
    });
  },
};
