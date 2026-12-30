import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import { recordAdminAudit } from "../../utils/auditLog";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { adminManagementRepository } from "./adminManagement.repository";
import { adminUsersService } from "./adminUsers.service";
import { reportsService, type ReportQuery, type ReportType } from "./reports.service";

export const adminManagementController = {
  // Coupons
  async listCoupons(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const search =
        typeof req.query.search === "string" ? req.query.search : undefined;
      const [items, total] = await adminManagementRepository.listCoupons(
        skip,
        limit,
        search
      );
      sendSuccess(
        res,
        { items, pagination: buildPaginationMeta(total, page, limit) },
        "Coupons fetched"
      );
    } catch (error) {
      next(error);
    }
  },
  async createCoupon(req: Request, res: Response, next: NextFunction) {
    try {
      const coupon = await adminManagementRepository.createCoupon(req.body);
      sendSuccess(res, coupon, "Coupon created", 201);
    } catch (error) {
      next(error);
    }
  },
  async updateCoupon(req: Request, res: Response, next: NextFunction) {
    try {
      const coupon = await adminManagementRepository.updateCoupon(
        String(req.params.id),
        req.body
      );
      sendSuccess(res, coupon, "Coupon updated");
    } catch (error) {
      next(error);
    }
  },
  async deleteCoupon(req: Request, res: Response, next: NextFunction) {
    try {
      const coupon = await adminManagementRepository.deleteCoupon(
        String(req.params.id)
      );
      sendSuccess(res, coupon, "Coupon deleted");
    } catch (error) {
      next(error);
    }
  },
  async getCouponUsages(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await adminManagementRepository.getCouponUsages(
        String(req.params.id)
      );
      sendSuccess(res, data, "Coupon usage history fetched");
    } catch (error) {
      next(error);
    }
  },

  // Banners
  async listBanners(_req: Request, res: Response, next: NextFunction) {
    try {
      const banners = await adminManagementRepository.listBanners();
      sendSuccess(res, banners, "Banners fetched");
    } catch (error) {
      next(error);
    }
  },
  async createBanner(req: Request, res: Response, next: NextFunction) {
    try {
      const banner = await adminManagementRepository.createBanner(req.body);
      sendSuccess(res, banner, "Banner created", 201);
    } catch (error) {
      next(error);
    }
  },
  async updateBanner(req: Request, res: Response, next: NextFunction) {
    try {
      const banner = await adminManagementRepository.updateBanner(
        String(req.params.id),
        req.body
      );
      sendSuccess(res, banner, "Banner updated");
    } catch (error) {
      next(error);
    }
  },
  async deleteBanner(req: Request, res: Response, next: NextFunction) {
    try {
      const banner = await adminManagementRepository.deleteBanner(
        String(req.params.id)
      );
      sendSuccess(res, banner, "Banner deleted");
    } catch (error) {
      next(error);
    }
  },

  // CMS Pages
  async listCmsPages(_req: Request, res: Response, next: NextFunction) {
    try {
      const pages = await adminManagementRepository.listCmsPages();
      sendSuccess(res, pages, "CMS pages fetched");
    } catch (error) {
      next(error);
    }
  },
  async createCmsPage(req: Request, res: Response, next: NextFunction) {
    try {
      const page = await adminManagementRepository.createCmsPage(req.body);
      sendSuccess(res, page, "CMS page created", 201);
    } catch (error) {
      next(error);
    }
  },
  async updateCmsPage(req: Request, res: Response, next: NextFunction) {
    try {
      const page = await adminManagementRepository.updateCmsPage(
        String(req.params.id),
        req.body
      );
      sendSuccess(res, page, "CMS page updated");
    } catch (error) {
      next(error);
    }
  },
  async deleteCmsPage(req: Request, res: Response, next: NextFunction) {
    try {
      const page = await adminManagementRepository.deleteCmsPage(
        String(req.params.id)
      );
      sendSuccess(res, page, "CMS page deleted");
    } catch (error) {
      next(error);
    }
  },

  // Customers
  async listCustomers(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const search =
        typeof req.query.search === "string" ? req.query.search : undefined;
      const [items, total] = await adminManagementRepository.listCustomers(
        skip,
        limit,
        search,
        {
          segment: typeof req.query.segment === "string" ? req.query.segment : undefined,
          startDate: typeof req.query.startDate === "string" ? req.query.startDate : undefined,
          endDate: typeof req.query.endDate === "string" ? req.query.endDate : undefined,
          minSpent: req.query.minSpent ? Number(req.query.minSpent) : undefined,
          maxSpent: req.query.maxSpent ? Number(req.query.maxSpent) : undefined,
          minOrders: req.query.minOrders ? Number(req.query.minOrders) : undefined,
          maxOrders: req.query.maxOrders ? Number(req.query.maxOrders) : undefined,
          location: typeof req.query.location === "string" ? req.query.location : undefined,
        }
      );
      sendSuccess(
        res,
        { items, pagination: buildPaginationMeta(total, page, limit) },
        "Customers fetched"
      );
    } catch (error) {
      next(error);
    }
  },
  async getCustomerDetail(req: Request, res: Response, next: NextFunction) {
    try {
      const customer = await adminManagementRepository.getCustomerDetail(
        String(req.params.id)
      );
      sendSuccess(res, customer, "Customer details fetched");
    } catch (error) {
      next(error);
    }
  },
  async updateCustomerNotes(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await adminManagementRepository.updateCustomerNotes(
        String(req.params.id),
        String(req.body.notes ?? "")
      );
      sendSuccess(res, result, "Customer notes saved");
    } catch (error) {
      next(error);
    }
  },
  async exportCustomers(req: Request, res: Response, next: NextFunction) {
    try {
      const search =
        typeof req.query.search === "string" ? req.query.search : undefined;
      const [items] = await adminManagementRepository.listCustomers(
        0,
        5000,
        search,
        {
          segment: typeof req.query.segment === "string" ? req.query.segment : undefined,
          startDate: typeof req.query.startDate === "string" ? req.query.startDate : undefined,
          endDate: typeof req.query.endDate === "string" ? req.query.endDate : undefined,
          minSpent: req.query.minSpent ? Number(req.query.minSpent) : undefined,
          maxSpent: req.query.maxSpent ? Number(req.query.maxSpent) : undefined,
          minOrders: req.query.minOrders ? Number(req.query.minOrders) : undefined,
          maxOrders: req.query.maxOrders ? Number(req.query.maxOrders) : undefined,
          location: typeof req.query.location === "string" ? req.query.location : undefined,
        }
      );
      const format = req.query.format === "xlsx" ? "xlsx" : "csv";
      const headers = [
        "Customer #",
        "Name",
        "Email",
        "Phone",
        "Segment",
        "Status",
        "Total Orders",
        "Total Spent",
        "AOV",
        "Last Order Date",
        "Registered At",
        "City",
        "State",
      ];
      const rows = items.map((c) => {
        const addr = c.addresses?.[0];
        const name = [c.firstName, c.lastName].filter(Boolean).join(" ") || c.email;
        return [
          c.customerProfile?.customerNumber ?? "",
          name,
          c.email,
          c.phone ?? "",
          c.segment,
          c.isActive ? "Active" : "Blocked/Inactive",
          c._count.orders,
          c.totalSpent,
          c.averageOrderValue,
          c.lastOrderDate ?? "",
          c.createdAt.toISOString(),
          addr?.city ?? "",
          addr?.state ?? "",
        ];
      });

      if (format === "xlsx") {
        const escXml = (v: unknown) =>
          String(v ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;");
        const headerXml = headers
          .map((h) => `<Cell><Data ss:Type="String">${escXml(h)}</Data></Cell>`)
          .join("");
        const bodyXml = rows
          .map(
            (r) =>
              `<Row>${r
                .map((c) => `<Cell><Data ss:Type="String">${escXml(c)}</Data></Cell>`)
                .join("")}</Row>`
          )
          .join("");
        res.setHeader("Content-Type", "application/vnd.ms-excel; charset=utf-8");
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="fdealz-customers-${new Date().toISOString().slice(0, 10)}.xls"`
        );
        res.status(200).send(`<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Customers"><Table><Row>${headerXml}</Row>${bodyXml}</Table></Worksheet>
</Workbook>`);
        return;
      }

      const escCsv = (v: unknown) => {
        const s = String(v ?? "");
        return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
      };
      res.setHeader("Content-Type", "text/csv; charset=utf-8");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="fdealz-customers-${new Date().toISOString().slice(0, 10)}.csv"`
      );
      res.status(200).send(
        [headers.map(escCsv).join(","), ...rows.map((r) => r.map(escCsv).join(","))].join("\n")
      );
    } catch (error) {
      next(error);
    }
  },
  async updateCustomer(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await adminUsersService.updateCustomer(
        String(req.params.id),
        req.body
      );
      sendSuccess(res, updated, "Customer updated");
    } catch (error) {
      next(error);
    }
  },
  async deleteCustomer(req: Request, res: Response, next: NextFunction) {
    try {
      await adminUsersService.deleteCustomer(String(req.params.id));
      sendSuccess(res, null, "Customer deleted");
    } catch (error) {
      next(error);
    }
  },

  // Sales & Reports
  async getReport(req: Request, res: Response, next: NextFunction) {
    try {
      const q: ReportQuery = {
        reportType: (req.query.reportType as ReportType) || "daily",
        startDate: typeof req.query.startDate === "string" ? req.query.startDate : undefined,
        endDate: typeof req.query.endDate === "string" ? req.query.endDate : undefined,
        product: typeof req.query.product === "string" ? req.query.product : undefined,
        categoryId: typeof req.query.categoryId === "string" ? req.query.categoryId : undefined,
        customer: typeof req.query.customer === "string" ? req.query.customer : undefined,
        paymentMethod: req.query.paymentMethod as ReportQuery["paymentMethod"],
        orderStatus: req.query.orderStatus as ReportQuery["orderStatus"],
        comparePrevious: req.query.comparePrevious === "true",
      };
      const report = await reportsService.generateReport(q);
      sendSuccess(res, report, "Report generated");
    } catch (error) {
      next(error);
    }
  },
  async exportReport(req: Request, res: Response, next: NextFunction) {
    try {
      const q: ReportQuery = {
        reportType: (req.query.reportType as ReportType) || "daily",
        startDate: typeof req.query.startDate === "string" ? req.query.startDate : undefined,
        endDate: typeof req.query.endDate === "string" ? req.query.endDate : undefined,
        product: typeof req.query.product === "string" ? req.query.product : undefined,
        categoryId: typeof req.query.categoryId === "string" ? req.query.categoryId : undefined,
        customer: typeof req.query.customer === "string" ? req.query.customer : undefined,
        paymentMethod: req.query.paymentMethod as ReportQuery["paymentMethod"],
        orderStatus: req.query.orderStatus as ReportQuery["orderStatus"],
      };
      const format = req.query.format === "xlsx" ? "xlsx" : "csv";
      const file = await reportsService.exportReport(q, format);
      res.setHeader("Content-Type", file.contentType);
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="${file.filename}"`
      );
      res.status(200).send(file.content);
    } catch (error) {
      next(error);
    }
  },

  // Staff, Roles & Permissions
  async listStaff(_req: Request, res: Response, next: NextFunction) {
    try {
      const staff = await adminManagementRepository.listStaff();
      sendSuccess(res, staff, "Staff fetched");
    } catch (error) {
      next(error);
    }
  },
  async createStaff(req: Request, res: Response, next: NextFunction) {
    try {
      const created = await adminUsersService.createStaff(req.body, req.user!);
      sendSuccess(res, created, "Staff account created", 201);
    } catch (error) {
      next(error);
    }
  },
  async updateStaff(req: Request, res: Response, next: NextFunction) {
    try {
      const updated = await adminUsersService.updateStaff(
        String(req.params.id),
        req.body,
        req.user!
      );
      sendSuccess(res, updated, "Staff account updated");
    } catch (error) {
      next(error);
    }
  },
  async deleteStaff(req: Request, res: Response, next: NextFunction) {
    try {
      await adminUsersService.deleteStaff(String(req.params.id), req.user!);
      sendSuccess(res, null, "Staff account deleted");
    } catch (error) {
      next(error);
    }
  },
  async listRoles(_req: Request, res: Response, next: NextFunction) {
    try {
      const roles = await adminManagementRepository.listRoles();
      sendSuccess(res, roles, "Roles fetched");
    } catch (error) {
      next(error);
    }
  },
  async listPermissions(_req: Request, res: Response, next: NextFunction) {
    try {
      const perms = await adminManagementRepository.listPermissions();
      sendSuccess(res, perms, "Permissions fetched");
    } catch (error) {
      next(error);
    }
  },
  async updateRolePermissions(req: Request, res: Response, next: NextFunction) {
    try {
      const role = await adminManagementRepository.updateRolePermissions(
        String(req.params.id),
        Array.isArray(req.body.permissionIds) ? req.body.permissionIds : []
      );
      void recordAdminAudit({
        adminUserId: req.user!.id,
        action: "ROLE_PERMISSIONS_UPDATED",
        entityType: "ROLE",
        entityId: String(req.params.id),
        changes: { permissionCount: (req.body.permissionIds ?? []).length },
      });
      sendSuccess(res, role, "Role permissions updated");
    } catch (error) {
      next(error);
    }
  },
  async listAuditLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const [items, total] = await adminManagementRepository.listAuditLogs(
        skip,
        limit,
        {
          entityType:
            typeof req.query.entityType === "string"
              ? req.query.entityType
              : undefined,
          action:
            typeof req.query.action === "string" ? req.query.action : undefined,
          search:
            typeof req.query.search === "string" ? req.query.search : undefined,
        }
      );
      sendSuccess(
        res,
        { items, pagination: buildPaginationMeta(total, page, limit) },
        "Audit logs fetched"
      );
    } catch (error) {
      next(error);
    }
  },

  // Store Settings
  async listSettings(_req: Request, res: Response, next: NextFunction) {
    try {
      const settings = await adminManagementRepository.listSettings();
      sendSuccess(res, settings, "Settings fetched");
    } catch (error) {
      next(error);
    }
  },
  async upsertSetting(req: Request, res: Response, next: NextFunction) {
    try {
      const setting = await adminManagementRepository.upsertSetting(
        req.body.key,
        req.body.value,
        req.body.group,
        req.body.description,
        req.user?.id
      );
      sendSuccess(res, setting, "Setting saved");
    } catch (error) {
      next(error);
    }
  },

  // Notifications
  async listNotifications(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await adminManagementRepository.listNotifications(
        req.user!.id,
        {
          scope: typeof req.query.scope === "string" ? req.query.scope : undefined,
          type: typeof req.query.type === "string" ? req.query.type : undefined,
          isRead: typeof req.query.isRead === "string" ? req.query.isRead : undefined,
        }
      );
      sendSuccess(res, result, "Notifications fetched");
    } catch (error) {
      next(error);
    }
  },
  async markRead(req: Request, res: Response, next: NextFunction) {
    try {
      const isRead = req.body?.isRead !== false;
      await adminManagementRepository.markNotificationReadAdmin(
        String(req.params.id),
        isRead
      );
      sendSuccess(
        res,
        null,
        isRead ? "Notification marked as read" : "Notification marked as unread"
      );
    } catch (error) {
      next(error);
    }
  },
  async markAllNotificationsRead(
    _req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      await adminManagementRepository.markAllNotificationsRead();
      sendSuccess(res, null, "All notifications marked as read");
    } catch (error) {
      next(error);
    }
  },
  async getNotificationConfig(
    _req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const cfg = await adminManagementRepository.getNotificationConfig();
      sendSuccess(res, cfg, "Notification configuration fetched");
    } catch (error) {
      next(error);
    }
  },
  async saveNotificationConfig(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const cfg = await adminManagementRepository.saveNotificationConfig(
        req.body
      );
      sendSuccess(res, cfg, "Notification settings saved");
    } catch (error) {
      next(error);
    }
  },
};
