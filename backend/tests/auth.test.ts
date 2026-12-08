import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import { authRepository } from "../src/modules/auth/auth.repository";
import { logAdminActivity } from "../src/services/audit.service";
import { hashToken, signRefreshToken } from "../src/utils/jwt";
import { hashPassword } from "../src/utils/password";

vi.mock("../src/utils/transaction", () => ({
  withTransaction: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn({})),
}));

vi.mock("../src/services/audit.service", () => ({
  logAdminActivity: vi.fn(),
}));

vi.mock("../src/modules/auth/auth.repository", () => ({
  authRepository: {
    findUserByEmailWithRbac: vi.fn(),
    findUserByIdWithRbac: vi.fn(),
    findRoleByName: vi.fn(),
    createCustomerUser: vi.fn(),
    updateLastLogin: vi.fn(),
    updatePasswordHash: vi.fn(),
    updateUserProfile: vi.fn(),
    createRefreshToken: vi.fn(),
    findRefreshTokenByHash: vi.fn(),
    revokeRefreshTokenById: vi.fn(),
    revokeAllUserRefreshTokens: vi.fn(),
  },
}));

const app = createApp();

function makeMockUser(options: {
  id: string;
  email: string;
  passwordHash: string;
  roles: string[];
  permissions?: string[];
}) {
  const perms = options.permissions ?? [];
  return {
    id: options.id,
    email: options.email,
    passwordHash: options.passwordHash,
    firstName: "Test",
    lastName: "User",
    phone: null,
    isActive: true,
    emailVerified: true,
    lastLoginAt: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    customerProfile: null,
    roles: options.roles.map((roleName, idx) => ({
      id: `ur-${idx}`,
      userId: options.id,
      roleId: `role-${idx}`,
      assignedAt: new Date(),
      role: {
        id: `role-${idx}`,
        name: roleName,
        description: roleName,
        isSystem: true,
        createdAt: new Date(),
        updatedAt: new Date(),
        permissions: perms.map((code, pIdx) => ({
          id: `rp-${pIdx}`,
          roleId: `role-${idx}`,
          permissionId: `perm-${pIdx}`,
          assignedAt: new Date(),
          permission: {
            id: `perm-${pIdx}`,
            code,
            module: "catalog",
            description: code,
            createdAt: new Date(),
          },
        })),
      },
    })),
  };
}

function extractCookie(setCookieHeaders: string[] | undefined, name: string) {
  const match = setCookieHeaders?.find((c) => c.startsWith(`${name}=`));
  if (!match) return undefined;
  return match.split(";")[0].split("=")[1];
}

describe("Authentication & RBAC", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("blocks unauthorized access to protected profile and admin routes", async () => {
    const profileRes = await request(app).get("/api/v1/auth/me");
    expect(profileRes.status).toBe(401);

    const adminMeRes = await request(app).get("/api/v1/admin/auth/me");
    expect(adminMeRes.status).toBe(401);
  });

  it("rejects expired access tokens with 401 TOKEN_EXPIRED", async () => {
    const expiredToken = jwt.sign(
      {
        sub: "user-1",
        email: "cust@example.com",
        roles: ["CUSTOMER"],
        permissions: [],
      },
      env.jwtAccessSecret,
      { expiresIn: -10 }
    );

    const res = await request(app)
      .get("/api/v1/auth/me")
      .set("Authorization", `Bearer ${expiredToken}`);

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.errors[0].code).toBe("TOKEN_EXPIRED");
  });

  it("logs in customer, rotates refresh token with CSRF, detects reuse, and logs out", async () => {
    const passwordHash = await hashPassword("Password123!");
    const customer = makeMockUser({
      id: "cust-1",
      email: "customer@example.com",
      passwordHash,
      roles: ["CUSTOMER"],
    });

    vi.mocked(authRepository.findUserByEmailWithRbac).mockResolvedValue(customer);
    vi.mocked(authRepository.findUserByIdWithRbac).mockResolvedValue(customer);

    const loginRes = await request(app)
      .post("/api/v1/auth/login")
      .send({ email: "customer@example.com", password: "Password123!" });

    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.user.roles).toEqual(["CUSTOMER"]);

    const setCookies = loginRes.headers["set-cookie"] as unknown as string[];
    const refreshCookie = extractCookie(setCookies, "refresh_token");
    const csrfCookie = extractCookie(setCookies, "csrf_token");
    expect(refreshCookie).toBeDefined();
    expect(csrfCookie).toBeDefined();

    // Missing CSRF header -> 403
    const noCsrfRes = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", [`refresh_token=${refreshCookie}`]);
    expect(noCsrfRes.status).toBe(403);

    // Valid refresh rotation -> 200 and revokes old token
    vi.mocked(authRepository.findRefreshTokenByHash).mockResolvedValueOnce({
      id: "rt-1",
      userId: "cust-1",
      tokenHash: hashToken(refreshCookie!),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      ipAddress: null,
      userAgent: null,
      createdAt: new Date(),
    });

    const refreshRes = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", [
        `refresh_token=${refreshCookie}`,
        `csrf_token=${csrfCookie}`,
      ])
      .set("X-CSRF-Token", csrfCookie!);

    expect(refreshRes.status).toBe(200);
    expect(authRepository.revokeRefreshTokenById).toHaveBeenCalledWith(
      "rt-1",
      expect.anything()
    );

    // Reuse detection: presenting an already-revoked token revokes all sessions
    const reused = signRefreshToken("cust-1");
    vi.mocked(authRepository.findRefreshTokenByHash).mockResolvedValueOnce({
      id: "rt-1",
      userId: "cust-1",
      tokenHash: hashToken(reused.token),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: new Date(),
      ipAddress: null,
      userAgent: null,
      createdAt: new Date(),
    });

    const reuseRes = await request(app)
      .post("/api/v1/auth/refresh")
      .set("Cookie", [
        `refresh_token=${reused.token}`,
        `csrf_token=${csrfCookie}`,
      ])
      .set("X-CSRF-Token", csrfCookie!);

    expect(reuseRes.status).toBe(401);
    expect(authRepository.revokeAllUserRefreshTokens).toHaveBeenCalledWith(
      "cust-1"
    );

    // Logout clears cookies and revokes token
    vi.mocked(authRepository.findRefreshTokenByHash).mockResolvedValueOnce({
      id: "rt-2",
      userId: "cust-1",
      tokenHash: hashToken(refreshCookie!),
      expiresAt: new Date(Date.now() + 60_000),
      revokedAt: null,
      ipAddress: null,
      userAgent: null,
      createdAt: new Date(),
    });

    const logoutRes = await request(app)
      .post("/api/v1/auth/logout")
      .set("Cookie", [
        `refresh_token=${refreshCookie}`,
        `csrf_token=${csrfCookie}`,
      ])
      .set("X-CSRF-Token", csrfCookie!);

    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.message).toBe("Logged out successfully");
  });

  it("blocks customer from admin login and enforces admin role restrictions", async () => {
    const passwordHash = await hashPassword("AdminPass123!");
    const customer = makeMockUser({
      id: "cust-2",
      email: "onlycustomer@example.com",
      passwordHash,
      roles: ["CUSTOMER"],
    });

    vi.mocked(authRepository.findUserByEmailWithRbac).mockResolvedValueOnce(
      customer
    );

    const blockedRes = await request(app)
      .post("/api/v1/admin/auth/login")
      .send({ email: "onlycustomer@example.com", password: "AdminPass123!" });

    expect(blockedRes.status).toBe(403);
    expect(blockedRes.body.errors[0].code).toBe("ADMIN_ROLE_REQUIRED");

    // Admin login succeeds for CATEGORY_MANAGER and records audit log
    const categoryManager = makeMockUser({
      id: "admin-1",
      email: "catmgr@example.com",
      passwordHash,
      roles: ["CATEGORY_MANAGER"],
      permissions: ["catalog:write"],
    });
    vi.mocked(authRepository.findUserByEmailWithRbac).mockResolvedValueOnce(
      categoryManager
    );

    const adminLoginRes = await request(app)
      .post("/api/v1/admin/auth/login")
      .send({ email: "catmgr@example.com", password: "AdminPass123!" });

    expect(adminLoginRes.status).toBe(200);
    expect(logAdminActivity).toHaveBeenCalledWith(
      expect.objectContaining({
        adminUserId: "admin-1",
        action: "ADMIN_LOGIN",
      })
    );

    // PRODUCT_MANAGER cannot create categories (requires SUPER_ADMIN or CATEGORY_MANAGER)
    const productManagerToken = jwt.sign(
      {
        sub: "admin-2",
        email: "prodmgr@example.com",
        roles: ["PRODUCT_MANAGER"],
        permissions: ["catalog:write"],
      },
      env.jwtAccessSecret,
      { expiresIn: "15m" }
    );

    const forbiddenCatRes = await request(app)
      .post("/api/v1/admin/categories")
      .set("Authorization", `Bearer ${productManagerToken}`)
      .send({ name: "Switches", slug: "switches" });

    expect(forbiddenCatRes.status).toBe(403);
  });
});
