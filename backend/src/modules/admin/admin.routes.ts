import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import { validate } from "../../middlewares/validate";
import { ADMIN_ROLES } from "../auth/auth.types";
import { adminManagementController } from "./adminManagement.controller";
import {
  createBannerSchema,
  createCmsPageSchema,
  createCouponSchema,
  updateBannerSchema,
  updateCmsPageSchema,
  updateCouponSchema,
  upsertSettingSchema,
} from "./adminMarketing.validation";
import { dashboardController } from "./dashboard.controller";

const adminRouter = Router();

adminRouter.use(authenticate, authorize(...ADMIN_ROLES));

// Dashboard Metrics & Reports
adminRouter.get("/dashboard/metrics", dashboardController.getMetrics);
adminRouter.get("/dashboard/export", dashboardController.exportReport);
adminRouter.get(
  "/reports",
  requirePermission("orders:read"),
  adminManagementController.getReport
);
adminRouter.get(
  "/reports/export",
  requirePermission("orders:read"),
  adminManagementController.exportReport
);

// Notifications
adminRouter.get("/notifications", adminManagementController.listNotifications);
adminRouter.patch("/notifications/:id/read", adminManagementController.markRead);
adminRouter.post(
  "/notifications/mark-all-read",
  adminManagementController.markAllNotificationsRead
);
adminRouter.get(
  "/notifications/settings",
  adminManagementController.getNotificationConfig
);
adminRouter.put(
  "/notifications/settings",
  requirePermission("settings:write"),
  adminManagementController.saveNotificationConfig
);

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
adminRouter.get(
  "/customers/export",
  requirePermission("customers:read"),
  adminManagementController.exportCustomers
);
adminRouter.get(
  "/customers/:id",
  requirePermission("customers:read"),
  adminManagementController.getCustomerDetail
);
adminRouter.patch(
  "/customers/:id/notes",
  requirePermission("users:write"),
  adminManagementController.updateCustomerNotes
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
adminRouter.get(
  "/coupons",
  requirePermission("marketing:write"),
  adminManagementController.listCoupons
);
adminRouter.post(
  "/coupons",
  requirePermission("marketing:write"),
  validate(createCouponSchema),
  adminManagementController.createCoupon
);
adminRouter.patch(
  "/coupons/:id",
  requirePermission("marketing:write"),
  validate(updateCouponSchema),
  adminManagementController.updateCoupon
);
adminRouter.delete(
  "/coupons/:id",
  requirePermission("marketing:write"),
  adminManagementController.deleteCoupon
);
adminRouter.get(
  "/coupons/:id/usages",
  requirePermission("marketing:write"),
  adminManagementController.getCouponUsages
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
  validate(createBannerSchema),
  adminManagementController.createBanner
);
adminRouter.patch(
  "/banners/:id",
  requirePermission("marketing:write"),
  validate(updateBannerSchema),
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
  validate(createCmsPageSchema),
  adminManagementController.createCmsPage
);
adminRouter.patch(
  "/cms/:id",
  requirePermission("marketing:write"),
  validate(updateCmsPageSchema),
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
const updateStaffSchema = z.object({
  params: z.object({ id: z.string().uuid("Invalid staff ID") }),
  body: createStaffSchema.shape.body
    .partial()
    .extend({ isActive: z.boolean().optional() }),
});

adminRouter.patch(
  "/staff/:id",
  requirePermission("users:write"),
  validate(updateStaffSchema),
  adminManagementController.updateStaff
);
adminRouter.delete(
  "/staff/:id",
  requirePermission("users:write"),
  adminManagementController.deleteStaff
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
adminRouter.put(
  "/roles/:id/permissions",
  authorize("SUPER_ADMIN"),
  adminManagementController.updateRolePermissions
);
adminRouter.get(
  "/audit-logs",
  requirePermission("users:read"),
  adminManagementController.listAuditLogs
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
  validate(upsertSettingSchema),
  adminManagementController.upsertSetting
);

export { adminRouter };
