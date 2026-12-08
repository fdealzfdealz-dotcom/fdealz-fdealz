export * from "./attribute";
export * from "./auth";
export * from "./brand";
export * from "./category";
export * from "./product";

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data?: T;
  errors?: Array<{ field?: string; message: string; code?: string }>;
}

export interface HealthStatus {
  status: string;
  service: string;
  environment: string;
  timestamp: string;
  uptime: number;
}
