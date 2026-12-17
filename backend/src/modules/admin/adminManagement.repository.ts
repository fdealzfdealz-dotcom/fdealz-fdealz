import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";

export const adminManagementRepository = {
  // Coupons
  listCoupons(skip: number, take: number, search?: string) {
    const where: Prisma.CouponWhereInput = search
      ? { code: { contains: search } }
      : {};
    return Promise.all([
      prisma.coupon.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
      }),
      prisma.coupon.count({ where }),
    ]);
  },
  createCoupon(data: Prisma.CouponCreateInput) {
    return prisma.coupon.create({ data });
  },
  updateCoupon(id: string, data: Prisma.CouponUpdateInput) {
    return prisma.coupon.update({ where: { id }, data });
  },
  deleteCoupon(id: string) {
    return prisma.coupon.delete({ where: { id } });
  },

  // Banners
  listBanners() {
    return prisma.banner.findMany({
      orderBy: [{ placement: "asc" }, { sortOrder: "asc" }],
    });
  },
  createBanner(data: Prisma.BannerCreateInput) {
    return prisma.banner.create({ data });
  },
  updateBanner(id: string, data: Prisma.BannerUpdateInput) {
    return prisma.banner.update({ where: { id }, data });
  },
  deleteBanner(id: string) {
    return prisma.banner.delete({ where: { id } });
  },

  // CMS Pages
  listCmsPages() {
    return prisma.cMSPage.findMany({ orderBy: { updatedAt: "desc" } });
  },
  createCmsPage(data: Prisma.CMSPageCreateInput) {
    return prisma.cMSPage.create({ data });
  },
  updateCmsPage(id: string, data: Prisma.CMSPageUpdateInput) {
    return prisma.cMSPage.update({ where: { id }, data });
  },
  deleteCmsPage(id: string) {
    return prisma.cMSPage.delete({ where: { id } });
  },

  // Customers
  listCustomers(skip: number, take: number, search?: string) {
    const where: Prisma.UserWhereInput = {
      roles: { some: { role: { name: "CUSTOMER" } } },
      ...(search
        ? {
            OR: [
              { email: { contains: search } },
              { firstName: { contains: search } },
              { lastName: { contains: search } },
              { phone: { contains: search } },
              { customerProfile: { is: { customerNumber: { contains: search } } } },
            ],
          }
        : {}),
    };
    return Promise.all([
      prisma.user.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          isActive: true,
          emailVerified: true,
          lastLoginAt: true,
          createdAt: true,
          customerProfile: {
            select: {
              customerNumber: true,
              companyName: true,
              taxId: true,
            },
          },
          addresses: {
            orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
            select: {
              id: true,
              label: true,
              fullName: true,
              phone: true,
              addressLine1: true,
              addressLine2: true,
              city: true,
              state: true,
              postalCode: true,
              country: true,
              isDefault: true,
            },
          },
          orders: {
            where: { status: { not: "CANCELLED" } },
            orderBy: { placedAt: "desc" },
            take: 5,
            select: {
              id: true,
              orderNumber: true,
              grandTotal: true,
              status: true,
              paymentStatus: true,
              placedAt: true,
            },
          },
          _count: {
            select: {
              orders: { where: { status: { not: "CANCELLED" } } },
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);
  },

  updateCustomer(
    id: string,
    data: {
      firstName?: string;
      lastName?: string;
      phone?: string | null;
      isActive?: boolean;
      companyName?: string | null;
      taxId?: string | null;
    }
  ) {
    return prisma.user.update({
      where: { id },
      data: {
        ...(data.firstName !== undefined && { firstName: data.firstName }),
        ...(data.lastName !== undefined && { lastName: data.lastName }),
        ...(data.phone !== undefined && { phone: data.phone }),
        ...(data.isActive !== undefined && { isActive: data.isActive }),
        ...(data.companyName !== undefined || data.taxId !== undefined
          ? {
              customerProfile: {
                upsert: {
                  create: {
                    companyName: data.companyName ?? undefined,
                    taxId: data.taxId ?? undefined,
                  },
                  update: {
                    ...(data.companyName !== undefined && {
                      companyName: data.companyName,
                    }),
                    ...(data.taxId !== undefined && { taxId: data.taxId }),
                  },
                },
              },
            }
          : {}),
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        isActive: true,
        createdAt: true,
        customerProfile: {
          select: {
            customerNumber: true,
            companyName: true,
            taxId: true,
          },
        },
        _count: { select: { orders: true } },
      },
    });
  },

  deleteCustomer(id: string) {
    return prisma.user.delete({
      where: { id },
    });
  },

  // Staff, Roles & Permissions
  listStaff() {
    return prisma.user.findMany({
      where: {
        roles: { some: { role: { name: { not: "CUSTOMER" } } } },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        isActive: true,
        lastLoginAt: true,
        roles: { include: { role: true } },
      },
    });
  },
  createStaffUser(data: {
    email: string;
    passwordHash: string;
    firstName: string;
    lastName: string;
    roleId: string;
  }) {
    return prisma.user.create({
      data: {
        email: data.email,
        passwordHash: data.passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        emailVerified: true,
        roles: { create: { roleId: data.roleId } },
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        roles: { include: { role: true } },
      },
    });
  },
  updateStaffUser(
    id: string,
    data: Prisma.UserUpdateInput,
    db: Prisma.TransactionClient = prisma
  ) {
    return db.user.update({
      where: { id },
      data,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        isActive: true,
        lastLoginAt: true,
        roles: { include: { role: true } },
      },
    });
  },
  listRoles() {
    return prisma.role.findMany({
      include: { permissions: { include: { permission: true } } },
      orderBy: { name: "asc" },
    });
  },
  listPermissions() {
    return prisma.permission.findMany({ orderBy: { code: "asc" } });
  },

  // Settings
  listSettings() {
    return prisma.storeSetting.findMany({ orderBy: { key: "asc" } });
  },
  upsertSetting(
    key: string,
    value: Prisma.InputJsonValue,
    group = "general",
    description?: string,
    adminUserId?: string
  ) {
    return prisma.storeSetting.upsert({
      where: { key },
      update: { value, group, description, updatedById: adminUserId },
      create: { key, value, group, description, updatedById: adminUserId },
    });
  },

  // Notifications
  listNotifications(userId: string) {
    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
  },
  markNotificationRead(id: string, userId: string) {
    return prisma.notification.updateMany({
      where: { id, userId },
      data: { isRead: true, readAt: new Date() },
    });
  },
};
