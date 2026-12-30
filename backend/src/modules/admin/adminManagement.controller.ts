import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { adminManagementRepository } from "./adminManagement.repository";
import { adminUsersService } from "./adminUsers.service";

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
        search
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
      const items = await adminManagementRepository.listNotifications(
        req.user!.id
      );
      sendSuccess(res, items, "Notifications fetched");
    } catch (error) {
      next(error);
    }
  },
  async markRead(req: Request, res: Response, next: NextFunction) {
    try {
      await adminManagementRepository.markNotificationRead(
        String(req.params.id),
        req.user!.id
      );
      sendSuccess(res, null, "Notification marked as read");
    } catch (error) {
      next(error);
    }
  },
};
