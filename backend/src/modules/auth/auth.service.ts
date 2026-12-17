import { logAdminActivity } from "../../services/audit.service";
import { AppError } from "../../utils/AppError";
import {
  hashToken,
  signAccessToken,
  signPasswordResetToken,
  signRefreshToken,
  verifyPasswordResetToken,
  verifyRefreshToken,
} from "../../utils/jwt";
import { hashPassword, verifyPassword } from "../../utils/password";
import { nextSequenceNumber } from "../../utils/sequence";
import { withTransaction } from "../../utils/transaction";
import { notificationService } from "../notifications/notification.service";
import { GUEST_PASSWORD_MARKER } from "../customer/ensureCustomerAccount";
import { authRepository } from "./auth.repository";
import {
  ADMIN_ROLES,
  type ChangePasswordDTO,
  type LoginDTO,
  type RegisterDTO,
  type RequestMeta,
  type ResetPasswordDTO,
  type UpdateProfileDTO,
} from "./auth.types";

type UserWithRbac = NonNullable<
  Awaited<ReturnType<typeof authRepository.findUserByIdWithRbac>>
>;

function extractRbac(user: UserWithRbac) {
  const roles = user.roles.map((ur) => ur.role.name);
  const permSet = new Set<string>();
  for (const ur of user.roles) {
    for (const rp of ur.role.permissions) {
      permSet.add(rp.permission.code);
    }
  }
  return { roles, permissions: Array.from(permSet) };
}

function sanitizeUser(user: UserWithRbac) {
  const { roles, permissions } = extractRbac(user);
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    isActive: user.isActive,
    emailVerified: user.emailVerified,
    lastLoginAt: user.lastLoginAt,
    roles,
    permissions,
    customerProfile: user.customerProfile,
  };
}

export const authService = {
  async registerCustomer(dto: RegisterDTO, meta: RequestMeta) {
    const existing = await authRepository.findUserByEmailWithRbac(dto.email);
    if (existing && existing.passwordHash !== GUEST_PASSWORD_MARKER) {
      throw new AppError("An account with this email already exists.", 409, [
        { field: "email", message: "Email already registered", code: "EMAIL_EXISTS" },
      ]);
    }

    const passwordHash = await hashPassword(dto.password);

    const result = await withTransaction(async (tx) => {
      const user = existing
        ? await tx.user.update({
            where: { id: existing.id },
            data: {
              passwordHash,
              firstName: dto.firstName,
              lastName: dto.lastName,
              phone: dto.phone,
            },
            include: {
              customerProfile: true,
              roles: {
                include: {
                  role: {
                    include: {
                      permissions: { include: { permission: true } },
                    },
                  },
                },
              },
            },
          })
        : await (async () => {
            let customerRole = await authRepository.findRoleByName("CUSTOMER", tx);
            if (!customerRole) {
              customerRole = await tx.role.create({
                data: { name: "CUSTOMER", description: "Standard customer", isSystem: true },
              });
            }

            return authRepository.createCustomerUser(
              {
                email: dto.email,
                passwordHash,
                firstName: dto.firstName,
                lastName: dto.lastName,
                phone: dto.phone,
                customerRoleId: customerRole.id,
                customerNumber: await nextSequenceNumber("customer", tx),
              },
              tx
            );
          })();

      const { roles, permissions } = extractRbac(user);
      const accessToken = signAccessToken({
        sub: user.id,
        email: user.email,
        roles,
        permissions,
      });
      const refresh = signRefreshToken(user.id);

      await authRepository.createRefreshToken(
        {
          userId: user.id,
          tokenHash: hashToken(refresh.token),
          expiresAt: refresh.expiresAt,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx
      );

      return {
        user: sanitizeUser(user),
        accessToken,
        refreshToken: refresh.token,
        refreshExpiresAt: refresh.expiresAt,
      };
    });

    notificationService
      .sendRegistration({
        userId: result.user.id,
        email: result.user.email,
        name: `${result.user.firstName ?? ""} ${result.user.lastName ?? ""}`.trim() || "Customer",
      })
      .catch(() => {});

    return result;
  },

  async loginCustomer(dto: LoginDTO, meta: RequestMeta) {
    const user = await authRepository.findUserByEmailWithRbac(dto.email);
    if (!user || !(await verifyPassword(dto.password, user.passwordHash))) {
      throw new AppError("Invalid email or password.", 401, [
        { message: "Invalid credentials", code: "INVALID_CREDENTIALS" },
      ]);
    }

    if (!user.isActive) {
      throw new AppError("Account is disabled.", 403, [
        { message: "Account disabled", code: "ACCOUNT_DISABLED" },
      ]);
    }

    return this.issueSessionForUser(user, meta);
  },

  async loginAdmin(dto: LoginDTO, meta: RequestMeta) {
    const user = await authRepository.findUserByEmailWithRbac(dto.email);
    if (!user || !(await verifyPassword(dto.password, user.passwordHash))) {
      throw new AppError("Invalid admin credentials.", 401, [
        { message: "Invalid credentials", code: "INVALID_CREDENTIALS" },
      ]);
    }

    if (!user.isActive) {
      throw new AppError("Admin account is disabled.", 403, [
        { message: "Account disabled", code: "ACCOUNT_DISABLED" },
      ]);
    }

    const { roles } = extractRbac(user);
    const hasAdminRole = roles.some((role) =>
      (ADMIN_ROLES as readonly string[]).includes(role)
    );
    if (!hasAdminRole) {
      throw new AppError("Access denied: admin role required.", 403, [
        { message: "Not an admin account", code: "ADMIN_ROLE_REQUIRED" },
      ]);
    }

    const session = await this.issueSessionForUser(user, meta);
    await logAdminActivity({
      adminUserId: user.id,
      action: "ADMIN_LOGIN",
      entityType: "User",
      entityId: user.id,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    return session;
  },

  async issueSessionForUser(user: UserWithRbac, meta: RequestMeta) {
    const { roles, permissions } = extractRbac(user);
    const accessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      roles,
      permissions,
    });
    const refresh = signRefreshToken(user.id);

    await withTransaction(async (tx) => {
      await authRepository.updateLastLogin(user.id, tx);
      await authRepository.createRefreshToken(
        {
          userId: user.id,
          tokenHash: hashToken(refresh.token),
          expiresAt: refresh.expiresAt,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx
      );
    });

    return {
      user: sanitizeUser(user),
      accessToken,
      refreshToken: refresh.token,
      refreshExpiresAt: refresh.expiresAt,
    };
  },

  async rotateRefreshToken(rawRefreshToken: string, meta: RequestMeta) {
    const payload = verifyRefreshToken(rawRefreshToken);
    const tokenHash = hashToken(rawRefreshToken);

    const stored = await authRepository.findRefreshTokenByHash(tokenHash);
    if (!stored) {
      throw new AppError("Invalid refresh token.", 401, [
        { message: "Refresh token not recognized", code: "INVALID_REFRESH_TOKEN" },
      ]);
    }

    // Reuse detection: if a previously revoked token is presented, revoke all user sessions
    if (stored.revokedAt) {
      await authRepository.revokeAllUserRefreshTokens(stored.userId);
      throw new AppError(
        "Refresh token reuse detected. All sessions have been revoked.",
        401,
        [{ message: "Session compromised", code: "TOKEN_REUSE_DETECTED" }]
      );
    }

    if (stored.expiresAt.getTime() < Date.now()) {
      throw new AppError("Refresh token expired.", 401, [
        { message: "Refresh token expired", code: "REFRESH_TOKEN_EXPIRED" },
      ]);
    }

    const user = await authRepository.findUserByIdWithRbac(payload.sub);
    if (!user || !user.isActive) {
      throw new AppError("User account is inactive or missing.", 401);
    }

    const { roles, permissions } = extractRbac(user);
    const nextAccessToken = signAccessToken({
      sub: user.id,
      email: user.email,
      roles,
      permissions,
    });
    const nextRefresh = signRefreshToken(user.id);

    await withTransaction(async (tx) => {
      await authRepository.revokeRefreshTokenById(stored.id, tx);
      await authRepository.createRefreshToken(
        {
          userId: user.id,
          tokenHash: hashToken(nextRefresh.token),
          expiresAt: nextRefresh.expiresAt,
          ipAddress: meta.ipAddress,
          userAgent: meta.userAgent,
        },
        tx
      );
    });

    return {
      user: sanitizeUser(user),
      accessToken: nextAccessToken,
      refreshToken: nextRefresh.token,
      refreshExpiresAt: nextRefresh.expiresAt,
    };
  },

  async logout(rawRefreshToken?: string, adminUserId?: string, meta?: RequestMeta) {
    if (rawRefreshToken) {
      const tokenHash = hashToken(rawRefreshToken);
      const stored = await authRepository.findRefreshTokenByHash(tokenHash);
      if (stored && !stored.revokedAt) {
        await authRepository.revokeRefreshTokenById(stored.id);
      }
    }

    if (adminUserId) {
      await logAdminActivity({
        adminUserId,
        action: "ADMIN_LOGOUT",
        entityType: "User",
        entityId: adminUserId,
        ipAddress: meta?.ipAddress,
        userAgent: meta?.userAgent,
      });
    }
  },

  async revokeAllSessions(userId: string) {
    await authRepository.revokeAllUserRefreshTokens(userId);
  },

  async forgotPassword(email: string) {
    const user = await authRepository.findUserByEmailWithRbac(email);
    if (!user) {
      // Do not leak email existence
      return { resetToken: undefined };
    }
    const resetToken = signPasswordResetToken(user.id, user.email);
    return { resetToken };
  },

  async resetPassword(dto: ResetPasswordDTO) {
    const payload = verifyPasswordResetToken(dto.token);
    const passwordHash = await hashPassword(dto.newPassword);

    await withTransaction(async (tx) => {
      await authRepository.updatePasswordHash(payload.sub, passwordHash, tx);
      await authRepository.revokeAllUserRefreshTokens(payload.sub, tx);
    });
  },

  async changePassword(userId: string, dto: ChangePasswordDTO) {
    const user = await authRepository.findUserByIdWithRbac(userId);
    if (!user) {
      throw new AppError("User not found.", 404);
    }

    const valid = await verifyPassword(dto.currentPassword, user.passwordHash);
    if (!valid) {
      throw new AppError("Current password is incorrect.", 400, [
        { field: "currentPassword", message: "Incorrect password", code: "INVALID_PASSWORD" },
      ]);
    }

    const passwordHash = await hashPassword(dto.newPassword);
    await withTransaction(async (tx) => {
      await authRepository.updatePasswordHash(userId, passwordHash, tx);
      await authRepository.revokeAllUserRefreshTokens(userId, tx);
    });
  },

  async getProfile(userId: string) {
    const user = await authRepository.findUserByIdWithRbac(userId);
    if (!user) {
      throw new AppError("User not found.", 404);
    }
    return sanitizeUser(user);
  },

  async updateProfile(userId: string, dto: UpdateProfileDTO) {
    const updated = await authRepository.updateUserProfile(userId, dto);
    return sanitizeUser(updated);
  },
};
