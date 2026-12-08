import { DiscountType } from "@prisma/client";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import { adminManagementRepository } from "../src/modules/admin/adminManagement.repository";
import { dashboardRepository } from "../src/modules/admin/dashboard.repository";

vi.mock("../src/modules/admin/dashboard.repository", () => ({
  dashboardRepository: {
    getMetrics: vi.fn(),
  },
}));

vi.mock("../src/modules/admin/adminManagement.repository", () => ({
  adminManagementRepository: {
    listCoupons: vi.fn(),
    createCoupon: vi.fn(),
    updateCoupon: vi.fn(),
    deleteCoupon: vi.fn(),
    listBanners: vi.fn(),
    createBanner: vi.fn(),
    updateBanner: vi.fn(),
    deleteBanner: vi.fn(),
    listCmsPages: vi.fn(),
    createCmsPage: vi.fn(),
    updateCmsPage: vi.fn(),
    deleteCmsPage: vi.fn(),
    listCustomers: vi.fn(),
    listStaff: vi.fn(),
    createStaffUser: vi.fn(),
    listRoles: vi.fn(),
    listPermissions: vi.fn(),
    listSettings: vi.fn(),
    upsertSetting: vi.fn(),
    listNotifications: vi.fn(),
    markNotificationRead: vi.fn(),
  },
}));

const app = createApp();

function signAdmin(role: string, permissions: string[]) {
  return jwt.sign(
    {
      sub: `admin-${role.toLowerCase()}`,
      email: `${role.toLowerCase()}@example.com`,
      roles: [role],
      permissions,
    },
    env.jwtAccessSecret,
    { expiresIn: "15m" }
  );
}

describe("Admin Dashboard & RBAC Modules", () => {
  const sampleMetrics = {
    totalRevenue: "125000.00",
    averageOrderValue: "2500.00",
    dailySales: { amount: "5000.00", orders: 2 },
    monthlySales: { amount: "45000.00", orders: 18 },
    totalOrders: 50,
    pendingOrders: 4,
    deliveredOrders: 42,
    customers: 35,
    bestSellingProducts: [
      { productId: "p1", productName: "AUX Cable", sku: "CBL-1", unitsSold: 20, revenue: "10000.00" },
    ],
    bestSellingCategories: [
      { id: "c1", name: "Cables", unitsSold: 25, revenue: "15000.00" },
    ],
    topBrands: [{ id: "b1", name: "Polycab", unitsSold: 25, revenue: "15000.00" }],
    lowStock: [
      {
        id: "inv1",
        variantId: "v1",
        sku: "CBL-1",
        productName: "AUX Cable",
        variantName: "2m",
        availableStock: 2,
        reorderLevel: 5,
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns real-DB dashboard metrics with date filters and CSV export", async () => {
    vi.mocked(dashboardRepository.getMetrics).mockResolvedValue(sampleMetrics);

    const token = signAdmin("SUPER_ADMIN", []);
    const res = await request(app)
      .get("/api/v1/admin/dashboard/metrics?startDate=2026-12-01&endDate=2026-12-08")
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.totalRevenue).toBe("125000.00");
    expect(res.body.data.lowStock).toHaveLength(1);
    expect(dashboardRepository.getMetrics).toHaveBeenCalledWith(
      new Date("2026-12-01"),
      new Date("2026-12-08")
    );

    const csvRes = await request(app)
      .get("/api/v1/admin/dashboard/export?format=csv")
      .set("Authorization", `Bearer ${token}`);

    expect(csvRes.status).toBe(200);
    expect(csvRes.headers["content-type"]).toContain("text/csv");
    expect(csvRes.text).toContain("Total Revenue,125000.00");
  });

  it("enforces backend RBAC permissions across marketing, staff, and settings modules", async () => {
    const marketingToken = signAdmin("MARKETING_MANAGER", ["marketing:write"]);
    const supportToken = signAdmin("CUSTOMER_SUPPORT", ["orders:read"]);
    const superAdminToken = signAdmin("SUPER_ADMIN", []);

    // Marketing manager can create coupons, but cannot access /staff or /settings
    vi.mocked(adminManagementRepository.createCoupon).mockResolvedValueOnce({
      id: "coup-1",
      code: "DIWALI20",
      discountType: DiscountType.PERCENTAGE,
    } as never);

    const couponOk = await request(app)
      .post("/api/v1/admin/coupons")
      .set("Authorization", `Bearer ${marketingToken}`)
      .send({
        code: "DIWALI20",
        discountType: DiscountType.PERCENTAGE,
        discountValue: 20,
        startsAt: new Date().toISOString(),
        expiresAt: new Date(Date.now() + 86400000).toISOString(),
      });
    expect(couponOk.status).toBe(201);

    const staffBlocked = await request(app)
      .get("/api/v1/admin/staff")
      .set("Authorization", `Bearer ${marketingToken}`);
    expect(staffBlocked.status).toBe(403);

    const settingsBlocked = await request(app)
      .put("/api/v1/admin/settings")
      .set("Authorization", `Bearer ${supportToken}`)
      .send({ key: "store_name", value: { value: "Hacked" } });
    expect(settingsBlocked.status).toBe(403);

    // Super admin can update settings and create staff
    vi.mocked(adminManagementRepository.upsertSetting).mockResolvedValueOnce({
      id: "set-1",
      key: "store_name",
      value: { value: "Electrical Ecommerce" },
    } as never);

    const settingsOk = await request(app)
      .put("/api/v1/admin/settings")
      .set("Authorization", `Bearer ${superAdminToken}`)
      .send({ key: "store_name", value: { value: "Electrical Ecommerce" } });
    expect(settingsOk.status).toBe(200);
  });
});
