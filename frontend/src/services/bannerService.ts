import type { ApiResponse } from "@/types";
import { apiRequest } from "./apiClient";

export interface StoreBanner {
  id: string;
  title: string;
  subtitle: string | null;
  imageUrl: string;
  mobileImageUrl: string | null;
  linkUrl: string | null;
  placement: string;
  sortOrder: number;
}

export const bannerService = {
  listPublic(placement?: string) {
    const qs = placement ? `?placement=${encodeURIComponent(placement)}` : "";
    return apiRequest<ApiResponse<StoreBanner[]>>(`/banners${qs}`);
  },
};
