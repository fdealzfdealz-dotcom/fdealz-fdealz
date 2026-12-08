import type { ApiResponse, HealthStatus } from "@/types";
import { apiRequest } from "./apiClient";

export function fetchHealthStatus(): Promise<ApiResponse<HealthStatus>> {
  return apiRequest<ApiResponse<HealthStatus>>("/health");
}
