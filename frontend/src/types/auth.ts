export interface CustomerProfile {
  id: string;
  userId: string;
  customerNumber: string | null;
  companyName: string | null;
  taxId: string | null;
  preferredCurrency: string;
  marketingOptIn: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  phone: string | null;
  isActive: boolean;
  emailVerified: boolean;
  lastLoginAt: string | null;
  roles: string[];
  permissions: string[];
  customerProfile: CustomerProfile | null;
}

export interface AuthSessionData {
  user: AuthUser;
  accessToken: string;
}

export interface RegisterPayload {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  firstName?: string;
  lastName?: string;
  phone?: string | null;
  companyName?: string | null;
  taxId?: string | null;
  preferredCurrency?: string;
  marketingOptIn?: boolean;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}
