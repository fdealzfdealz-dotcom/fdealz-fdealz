import { DiscountType } from "@prisma/client";
import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import { validate } from "../../middlewares/validate";
import { ADMIN_ROLES } from "../auth/auth.types";
import { adminManagementController } from "./adminManagement.controller";
import { dashboardController } from "./dashboard.controller";

const adminRouter = Router();

adminRouter.use(authenticate, authorize(...ADMIN_ROLES));

// Dashboard Metrics & Reports
adminRouter.get("/dashboard/metrics", dashboardController.getMetrics);
adminRouter.get("/dashboard/export", dashboardController.exportReport);

// Notifications
adminRouter.get("/notifications", adminManagementController.listNotifications);
adminRouter.patch("/notifications/:id/read", adminManagementController.markRead);

// Customers
const updateCustomerSchema = z.object({
  body: z.object({
    firstName: z.string().trim().min(1).max(80).optional(),
    lastName: z.string().trim().min(1).max(80).optional(),
    phone: z.string().trim().max(20).nullable().optional(),
    isActive: z.boolean().optional(),
    companyName: z.string().trim().max(150).nullable().optional(),
    taxId: z.string().trim().max(50).nullable().optional(),
  }),
});

adminRouter.get(
  "/customers",
  requirePermission("customers:read"),
  adminManagementController.listCustomers
);
adminRouter.patch(
  "/customers/:id",
  requirePermission("users:write"),
  validate(updateCustomerSchema),
  adminManagementController.updateCustomer
);
adminRouter.delete(
  "/customers/:id",
  requirePermission("users:write"),
  adminManagementController.deleteCustomer
);

// Coupons
const couponSchema = z.object({
  body: z.object({
    code: z.string().trim().min(2).max(50),
    description: z.string().trim().max(300).optional(),
    discountType: z.nativeEnum(DiscountType),
    discountValue: z.coerce.number().nonnegative(),
    minOrderAmount: z.coerce.number().nonnegative().optional(),
    maxDiscountAmount: z.coerce.number().nonnegative().optional(),
    usageLimit: z.coerce.number().int().positive().optional(),
    startsAt: z.string(),
    expiresAt: z.string(),
    isActive: z.boolean().optional(),
  }),
});

adminRouter.get(
  "/coupons",
  requirePermission("marketing:write"),
  adminManagementController.listCoupons
);
adminRouter.post(
  "/coupons",
  requirePermission("marketing:write"),
  validate(couponSchema),
  adminManagementController.createCoupon
);
adminRouter.patch(
  "/coupons/:id",
  requirePermission("marketing:write"),
  adminManagementController.updateCoupon
);
adminRouter.delete(
  "/coupons/:id",
  requirePermission("marketing:write"),
  adminManagementController.deleteCoupon
);

// Banners
adminRouter.get(
  "/banners",
  requirePermission("marketing:write"),
  adminManagementController.listBanners
);
adminRouter.post(
  "/banners",
  requirePermission("marketing:write"),
  adminManagementController.createBanner
);
adminRouter.patch(
  "/banners/:id",
  requirePermission("marketing:write"),
  adminManagementController.updateBanner
);
adminRouter.delete(
  "/banners/:id",
  requirePermission("marketing:write"),
  adminManagementController.deleteBanner
);

// CMS Pages
adminRouter.get(
  "/cms",
  requirePermission("marketing:write"),
  adminManagementController.listCmsPages
);
adminRouter.post(
  "/cms",
  requirePermission("marketing:write"),
  adminManagementController.createCmsPage
);
adminRouter.patch(
  "/cms/:id",
  requirePermission("marketing:write"),
  adminManagementController.updateCmsPage
);
adminRouter.delete(
  "/cms/:id",
  requirePermission("marketing:write"),
  adminManagementController.deleteCmsPage
);

// Staff, Roles & Permissions
const createStaffSchema = z.object({
  body: z.object({
    email: z.string().trim().email().toLowerCase(),
    password: z.string().min(8),
    firstName: z.string().trim().min(1),
    lastName: z.string().trim().min(1),
    roleId: z.string().uuid(),
  }),
});

adminRouter.get(
  "/staff",
  requirePermission("users:read"),
  adminManagementController.listStaff
);
adminRouter.post(
  "/staff",
  requirePermission("users:write"),
  validate(createStaffSchema),
  adminManagementController.createStaff
);
adminRouter.get(
  "/roles",
  requirePermission("users:read"),
  adminManagementController.listRoles
);
adminRouter.get(
  "/permissions",
  requirePermission("users:read"),
  adminManagementController.listPermissions
);

// Store Settings
adminRouter.get(
  "/settings",
  requirePermission("settings:write"),
  adminManagementController.listSettings
);
adminRouter.put(
  "/settings",
  requirePermission("settings:write"),
  adminManagementController.upsertSetting
);

export { adminRouter };
