export const ADMIN_ROLES = [
  "SUPER_ADMIN",
  "PRODUCT_MANAGER",
  "CATEGORY_MANAGER",
  "INVENTORY_MANAGER",
  "ORDER_MANAGER",
  "FINANCE_MANAGER",
  "CUSTOMER_SUPPORT",
  "MARKETING_MANAGER",
] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export interface RegisterDTO {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export interface LoginDTO {
  email: string;
  password: string;
}

export interface ForgotPasswordDTO {
  email: string;
}

export interface ResetPasswordDTO {
  token: string;
  newPassword: string;
}

export interface ChangePasswordDTO {
  currentPassword: string;
  newPassword: string;
}

export interface UpdateProfileDTO {
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  companyName?: string | null;
  taxId?: string | null;
  preferredCurrency?: string;
  marketingOptIn?: boolean;
}

export interface RequestMeta {
  ipAddress?: string;
  userAgent?: string;
}
