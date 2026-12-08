import type {
  ApiResponse,
  AuthSessionData,
  AuthUser,
  ChangePasswordPayload,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
} from "@/types";
import { apiRequest } from "./apiClient";

export const authService = {
  register(payload: RegisterPayload) {
    return apiRequest<ApiResponse<AuthSessionData>>("/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  login(payload: LoginPayload) {
    return apiRequest<ApiResponse<AuthSessionData>>("/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  adminLogin(payload: LoginPayload) {
    return apiRequest<ApiResponse<AuthSessionData>>("/admin/auth/login", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  refresh() {
    return apiRequest<ApiResponse<AuthSessionData>>("/auth/refresh", {
      method: "POST",
    });
  },

  logout() {
    return apiRequest<ApiResponse<null>>("/auth/logout", {
      method: "POST",
    });
  },

  adminLogout() {
    return apiRequest<ApiResponse<null>>("/admin/auth/logout", {
      method: "POST",
    });
  },

  forgotPassword(email: string) {
    return apiRequest<ApiResponse<{ resetToken?: string } | null>>(
      "/auth/forgot-password",
      {
        method: "POST",
        body: JSON.stringify({ email }),
      }
    );
  },

  resetPassword(token: string, newPassword: string) {
    return apiRequest<ApiResponse<null>>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, newPassword }),
    });
  },

  changePassword(payload: ChangePasswordPayload) {
    return apiRequest<ApiResponse<null>>("/auth/change-password", {
      method: "POST",
      body: JSON.stringify(payload),
    });
  },

  getProfile() {
    return apiRequest<ApiResponse<AuthUser>>("/auth/me");
  },

  updateProfile(payload: UpdateProfilePayload) {
    return apiRequest<ApiResponse<AuthUser>>("/auth/me", {
      method: "PATCH",
      body: JSON.stringify(payload),
    });
  },
};
