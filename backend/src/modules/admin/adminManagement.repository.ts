import type { Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";
import {
  getAllCouponRules,
  saveCouponRules,
  type CouponRules,
} from "../coupons/couponValidator";

export const adminManagementRepository = {
  // Coupons
  async listCoupons(skip: number, take: number, search?: string) {
    const where: Prisma.CouponWhereInput = search
      ? { code: { contains: search } }
      : {};
    const [coupons, total, rulesMap] = await Promise.all([
      prisma.coupon.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
      }),
      prisma.coupon.count({ where }),
      getAllCouponRules(),
    ]);

    const codes = coupons.map((c) => c.code);
    const orderAggs =
      codes.length > 0
        ? await prisma.order.groupBy({
            by: ["couponCode"],
            where: {
              couponCode: { in: codes },
              status: { not: "CANCELLED" },
              orderNumber: { not: { startsWith: "CHK-" } },
            },
            _sum: { grandTotal: true, discountTotal: true },
            _count: { id: true },
          })
        : [];
    const perfMap = new Map(
      orderAggs.map((o) => [
        o.couponCode ?? "",
        {
          orders: o._count.id,
          generatedRevenue: Number(o._sum.grandTotal ?? 0).toFixed(2),
          totalDiscountUtilized: Number(o._sum.discountTotal ?? 0).toFixed(2),
        },
      ])
    );

    const items = coupons.map((c) => ({
      ...c,
      rules: rulesMap[c.id] ?? {},
      performance: perfMap.get(c.code) ?? {
        orders: 0,
        generatedRevenue: "0.00",
        totalDiscountUtilized: "0.00",
      },
    }));

    return [items, total] as const;
  },
  async createCoupon(
    data: Prisma.CouponCreateInput & { rules?: CouponRules }
  ) {
    const { rules, ...couponData } = data;
    const created = await prisma.coupon.create({ data: couponData });
    if (rules) {
      await saveCouponRules(created.id, rules);
    }
    return { ...created, rules: rules ?? {} };
  },
  async updateCoupon(
    id: string,
    data: Prisma.CouponUpdateInput & { rules?: CouponRules }
  ) {
    const { rules, ...couponData } = data;
    const updated =
      Object.keys(couponData).length > 0
        ? await prisma.coupon.update({ where: { id }, data: couponData })
        : await prisma.coupon.findUniqueOrThrow({ where: { id } });
    if (rules !== undefined) {
      await saveCouponRules(id, rules);
    }
    const rulesMap = await getAllCouponRules();
    return { ...updated, rules: rulesMap[id] ?? {} };
  },
  async deleteCoupon(id: string) {
    await saveCouponRules(id, null);
    return prisma.coupon.delete({ where: { id } });
  },
  async getCouponUsages(couponId: string) {
    const coupon = await prisma.coupon.findUniqueOrThrow({
      where: { id: couponId },
    });
    const [usages, orders] = await Promise.all([
      prisma.couponUsage.findMany({
        where: { couponId },
        orderBy: { usedAt: "desc" },
        take: 100,
        include: {
          user: { select: { email: true, firstName: true, lastName: true } },
          order: {
            select: {
              id: true,
              orderNumber: true,
              grandTotal: true,
              discountTotal: true,
              placedAt: true,
              status: true,
            },
          },
        },
      }),
      prisma.order.findMany({
        where: {
          couponCode: coupon.code,
          orderNumber: { not: { startsWith: "CHK-" } },
        },
        orderBy: { placedAt: "desc" },
        take: 100,
        select: {
          id: true,
          orderNumber: true,
          grandTotal: true,
          discountTotal: true,
          placedAt: true,
          status: true,
          guestEmail: true,
          user: { select: { email: true, firstName: true, lastName: true } },
        },
      }),
    ]);
    return { coupon, usages, orders };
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
  async listCustomers(
    skip: number,
    take: number,
    search?: string,
    filters?: {
      segment?: string;
      startDate?: string;
      endDate?: string;
      minSpent?: number;
      maxSpent?: number;
      minOrders?: number;
      maxOrders?: number;
      location?: string;
    }
  ) {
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
      ...((filters?.startDate || filters?.endDate) && {
        createdAt: {
          ...(filters.startDate && { gte: new Date(filters.startDate) }),
          ...(filters.endDate && { lte: new Date(filters.endDate) }),
        },
      }),
      ...(filters?.location?.trim() && {
        addresses: {
          some: {
            OR: [
              { city: { contains: filters.location.trim() } },
              { state: { contains: filters.location.trim() } },
              { postalCode: { contains: filters.location.trim() } },
            ],
          },
        },
      }),
    };

    const allUsers = await prisma.user.findMany({
      where,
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
          where: {
            status: { not: "CANCELLED" },
            orderNumber: { not: { startsWith: "CHK-" } },
          },
          orderBy: { placedAt: "desc" },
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
            orders: {
              where: {
                status: { not: "CANCELLED" },
                orderNumber: { not: { startsWith: "CHK-" } },
              },
            },
          },
        },
      },
    });

    const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
    const ninetyDaysAgo = Date.now() - 90 * 24 * 60 * 60 * 1000;

    const enriched = allUsers.map((u) => {
      const totalOrders = u.orders.length;
      const totalSpentNum = u.orders.reduce((s, o) => s + Number(o.grandTotal), 0);
      const aovNum = totalOrders > 0 ? totalSpentNum / totalOrders : 0;
      const lastOrderDate = u.orders[0]?.placedAt ?? null;

      let segment: "VIP" | "High-Value" | "Returning" | "New" | "Inactive" = "New";
      if (!u.isActive || (lastOrderDate && lastOrderDate.getTime() < ninetyDaysAgo)) {
        segment = "Inactive";
      } else if (totalOrders >= 5 || totalSpentNum >= 25000) {
        segment = "VIP";
      } else if (totalSpentNum >= 10000) {
        segment = "High-Value";
      } else if (totalOrders >= 2) {
        segment = "Returning";
      } else if (u.createdAt.getTime() >= thirtyDaysAgo || totalOrders <= 1) {
        segment = "New";
      }

      return {
        ...u,
        orders: u.orders.slice(0, 5),
        totalSpent: totalSpentNum.toFixed(2),
        averageOrderValue: aovNum.toFixed(2),
        lastOrderDate: lastOrderDate ? lastOrderDate.toISOString() : null,
        segment,
      };
    });

    const filtered = enriched.filter((c) => {
      const spent = Number(c.totalSpent);
      const ordCount = c._count.orders;
      if (filters?.segment && filters.segment !== "all") {
        if (filters.segment === "vip" && c.segment !== "VIP") return false;
        if (filters.segment === "high_value" && c.segment !== "High-Value" && spent < 10000) return false;
        if (filters.segment === "returning" && ordCount < 2) return false;
        if (filters.segment === "new" && c.segment !== "New") return false;
        if (filters.segment === "inactive" && c.segment !== "Inactive" && c.isActive) return false;
      }
      if (filters?.minSpent !== undefined && spent < filters.minSpent) return false;
      if (filters?.maxSpent !== undefined && spent > filters.maxSpent) return false;
      if (filters?.minOrders !== undefined && ordCount < filters.minOrders) return false;
      if (filters?.maxOrders !== undefined && ordCount > filters.maxOrders) return false;
      return true;
    });

    return [filtered.slice(skip, skip + take), filtered.length] as const;
  },

  async getCustomerDetail(id: string) {
    const [user, notesSetting] = await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id },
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
            select: { customerNumber: true, companyName: true, taxId: true },
          },
          addresses: { orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }] },
          orders: {
            where: { orderNumber: { not: { startsWith: "CHK-" } } },
            orderBy: { placedAt: "desc" },
            include: {
              payments: { include: { refunds: true } },
            },
          },
          returnRequests: {
            orderBy: { requestedAt: "desc" },
            include: {
              order: { select: { orderNumber: true } },
              refunds: true,
            },
          },
          couponUsages: {
            orderBy: { usedAt: "desc" },
            include: {
              coupon: { select: { code: true, discountType: true } },
              order: { select: { orderNumber: true, grandTotal: true } },
            },
          },
          wishlists: {
            include: {
              items: {
                orderBy: { createdAt: "desc" },
                include: {
                  product: { select: { id: true, name: true, slug: true, basePrice: true } },
                  variant: { select: { name: true, sku: true, price: true } },
                },
              },
            },
          },
          reviews: {
            orderBy: { createdAt: "desc" },
            include: {
              product: { select: { id: true, name: true, slug: true } },
            },
          },
        },
      }),
      prisma.storeSetting.findUnique({ where: { key: "customer_notes" } }),
    ]);

    let notesMap: Record<string, string> = {};
    if (notesSetting) {
      const val = notesSetting.value as unknown;
      if (typeof val === "string") {
        try {
          notesMap = JSON.parse(val);
        } catch {
          notesMap = {};
        }
      } else if (val && typeof val === "object") {
        notesMap = val as Record<string, string>;
      }
    }

    const validOrders = user.orders.filter((o) => o.status !== "CANCELLED");
    const totalSpent = validOrders.reduce((s, o) => s + Number(o.grandTotal), 0);
    const aov = validOrders.length > 0 ? totalSpent / validOrders.length : 0;

    return {
      ...user,
      wishlistItems: user.wishlists.flatMap((w) => w.items),
      totalOrders: validOrders.length,
      totalSpent: totalSpent.toFixed(2),
      averageOrderValue: aov.toFixed(2),
      lastOrderDate: validOrders[0]?.placedAt ?? null,
      notes: notesMap[id] ?? "",
    };
  },

  async updateCustomerNotes(id: string, notes: string) {
    const row = await prisma.storeSetting.findUnique({
      where: { key: "customer_notes" },
    });
    let map: Record<string, string> = {};
    if (row) {
      const val = row.value as unknown;
      if (typeof val === "string") {
        try {
          map = JSON.parse(val);
        } catch {
          map = {};
        }
      } else if (val && typeof val === "object") {
        map = val as Record<string, string>;
      }
    }
    map[id] = notes;
    await prisma.storeSetting.upsert({
      where: { key: "customer_notes" },
      create: {
        key: "customer_notes",
        value: JSON.stringify(map),
        group: "customers",
      },
      update: { value: JSON.stringify(map) },
    });
    return { id, notes };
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
  async listRoles() {
    // Ensure standard roles & granular permissions exist
    const standardRoles = [
      { name: "SUPER_ADMIN", description: "Full system access" },
      { name: "ORDER_MANAGER", description: "Manage orders, shipments & returns" },
      { name: "PRODUCT_MANAGER", description: "Manage products, brands & reviews" },
      { name: "INVENTORY_MANAGER", description: "Manage stock & warehouse alerts" },
      { name: "FINANCE_MANAGER", description: "Manage payments, refunds, taxes & reports" },
      { name: "CUSTOMER_SUPPORT", description: "Assist customers, orders & returns" },
    ];
    for (const r of standardRoles) {
      await prisma.role.upsert({
        where: { name: r.name },
        create: { name: r.name, description: r.description, isSystem: true },
        update: {},
      });
    }

    return prisma.role.findMany({
      include: { permissions: { include: { permission: true } } },
      orderBy: { name: "asc" },
    });
  },
  async listPermissions() {
    const standardPerms = [
      { code: "orders:read", module: "Orders", description: "View orders" },
      { code: "orders:write", module: "Orders", description: "Create & edit orders" },
      { code: "orders:approve", module: "Orders", description: "Approve returns & cancellations" },
      { code: "orders:export", module: "Orders", description: "Export orders" },
      { code: "catalog:read", module: "Products & Categories", description: "View products & categories" },
      { code: "catalog:write", module: "Products & Categories", description: "Create & edit products" },
      { code: "catalog:delete", module: "Products & Categories", description: "Delete products & categories" },
      { code: "catalog:export", module: "Products & Categories", description: "Export catalog data" },
      { code: "inventory:read", module: "Inventory", description: "View stock levels" },
      { code: "inventory:write", module: "Inventory", description: "Adjust stock & thresholds" },
      { code: "inventory:export", module: "Inventory", description: "Export inventory reports" },
      { code: "payments:read", module: "Payments & Finance", description: "View payments & reports" },
      { code: "payments:approve", module: "Payments & Finance", description: "Approve refunds & reconciliation" },
      { code: "payments:export", module: "Payments & Finance", description: "Export financial reports" },
      { code: "customers:read", module: "Customers", description: "View customer profiles" },
      { code: "customers:export", module: "Customers", description: "Export customer data" },
      { code: "marketing:write", module: "Marketing & CMS", description: "Manage coupons, banners & CMS" },
      { code: "users:read", module: "Staff & Roles", description: "View staff & roles" },
      { code: "users:write", module: "Staff & Roles", description: "Manage staff & permissions" },
      { code: "settings:write", module: "Settings", description: "Configure store settings" },
    ];
    for (const p of standardPerms) {
      await prisma.permission.upsert({
        where: { code: p.code },
        create: p,
        update: {},
      });
    }
    return prisma.permission.findMany({
      orderBy: [{ module: "asc" }, { code: "asc" }],
    });
  },
  async updateRolePermissions(roleId: string, permissionIds: string[]) {
    const role = await prisma.role.findUniqueOrThrow({ where: { id: roleId } });
    await prisma.$transaction([
      prisma.rolePermission.deleteMany({ where: { roleId } }),
      ...(permissionIds.length > 0
        ? [
            prisma.rolePermission.createMany({
              data: permissionIds.map((permissionId) => ({
                roleId,
                permissionId,
              })),
              skipDuplicates: true,
            }),
          ]
        : []),
    ]);
    return prisma.role.findUnique({
      where: { id: role.id },
      include: { permissions: { include: { permission: true } } },
    });
  },
  async listAuditLogs(
    skip: number,
    take: number,
    filters?: { entityType?: string; action?: string; search?: string }
  ) {
    const where: Prisma.AdminActivityLogWhereInput = {
      ...(filters?.entityType && { entityType: filters.entityType }),
      ...(filters?.action && { action: { contains: filters.action } }),
      ...(filters?.search && {
        OR: [
          { action: { contains: filters.search } },
          { entityType: { contains: filters.search } },
          { entityId: { contains: filters.search } },
          { adminUser: { email: { contains: filters.search } } },
        ],
      }),
    };
    const [items, total] = await Promise.all([
      prisma.adminActivityLog.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: {
          adminUser: {
            select: { id: true, email: true, firstName: true, lastName: true },
          },
        },
      }),
      prisma.adminActivityLog.count({ where }),
    ]);
    return [items, total] as const;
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
  async listNotifications(
    userId: string,
    filters?: { scope?: string; type?: string; isRead?: string }
  ) {
    if (filters?.scope === "all") {
      const where: Prisma.NotificationWhereInput = {
        ...(filters.type && { type: filters.type }),
        ...(filters.isRead === "unread" && { isRead: false }),
        ...(filters.isRead === "read" && { isRead: true }),
      };
      const [items, unreadCount] = await Promise.all([
        prisma.notification.findMany({
          where,
          orderBy: { createdAt: "desc" },
          take: 100,
          include: {
            user: { select: { email: true, firstName: true, lastName: true } },
          },
        }),
        prisma.notification.count({ where: { isRead: false } }),
      ]);
      return { items, unreadCount };
    }

    return prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
    });
  },
  markNotificationRead(id: string, userId: string, isRead = true) {
    return prisma.notification.updateMany({
      where: { id, ...(isRead ? {} : {}), userId },
      data: { isRead, readAt: isRead ? new Date() : null },
    });
  },
  markNotificationReadAdmin(id: string, isRead = true) {
    return prisma.notification.update({
      where: { id },
      data: { isRead, readAt: isRead ? new Date() : null },
    });
  },
  markAllNotificationsRead() {
    return prisma.notification.updateMany({
      where: { isRead: false },
      data: { isRead: true, readAt: new Date() },
    });
  },
  async getNotificationConfig() {
    const row = await prisma.storeSetting.findUnique({
      where: { key: "notification_config" },
    });
    const defaults = {
      emailEnabled: true,
      smsEnabled: false,
      smsProvider: "MSG91",
      smsSenderId: "FDEALZ",
      smsApiKey: "",
      whatsappEnabled: false,
      whatsappPhoneNumberId: "",
      whatsappAccessToken: "",
      lowStockAlertEmail: "",
      templates: {
        NEW_ORDER: {
          subject: "Order Confirmed: {{orderNumber}}",
          body: "Hi {{customerName}}, your order {{orderNumber}} for {{totalAmount}} has been placed.",
        },
        PAYMENT_SUCCESS: {
          subject: "Payment Received for {{orderNumber}}",
          body: "Hi {{customerName}}, we received your payment of {{amount}} for {{orderNumber}}.",
        },
        PAYMENT_FAILED: {
          subject: "Payment Failed for {{orderNumber}}",
          body: "Hi {{customerName}}, your payment for {{orderNumber}} failed. Please retry.",
        },
        LOW_STOCK: {
          subject: "Low Stock Alert: {{sku}}",
          body: "SKU {{sku}} ({{productName}}) is low on stock ({{available}} remaining).",
        },
        ORDER_CANCELLED: {
          subject: "Order Cancelled: {{orderNumber}}",
          body: "Hi {{customerName}}, your order {{orderNumber}} has been cancelled. Reason: {{reason}}.",
        },
        RETURN_REFUND: {
          subject: "Return / Refund Update for {{orderNumber}}",
          body: "Hi {{customerName}}, your return/refund request for {{orderNumber}} is {{status}}.",
        },
        CUSTOMER_REGISTRATION: {
          subject: "Welcome to FDealz, {{name}}!",
          body: "Hi {{name}}, your FDealz account has been created successfully.",
        },
      },
    };
    if (!row) return defaults;
    const raw = row.value as unknown;
    const parsed =
      typeof raw === "string"
        ? (JSON.parse(raw) as Record<string, unknown>)
        : (raw as Record<string, unknown>);
    return {
      ...defaults,
      ...parsed,
      templates: {
        ...defaults.templates,
        ...((parsed?.templates as Record<string, unknown>) ?? {}),
      },
    };
  },
  async saveNotificationConfig(config: Record<string, unknown>) {
    await prisma.storeSetting.upsert({
      where: { key: "notification_config" },
      create: {
        key: "notification_config",
        value: JSON.stringify(config),
        group: "notifications",
      },
      update: { value: JSON.stringify(config) },
    });
    return this.getNotificationConfig();
  },
};
