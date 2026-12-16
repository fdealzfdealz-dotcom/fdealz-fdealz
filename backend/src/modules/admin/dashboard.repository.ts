import { OrderStatus, PaymentStatus, type Prisma } from "@prisma/client";
import { prisma } from "../../config/prisma";

export const dashboardRepository = {
  async getMetrics(startDate?: Date, endDate?: Date) {
    const dateFilter: Prisma.DateTimeFilter | undefined =
      startDate || endDate
        ? {
            ...(startDate && { gte: startDate }),
            ...(endDate && { lte: endDate }),
          }
        : undefined;

    const orderWhere: Prisma.OrderWhereInput = dateFilter
      ? { placedAt: dateFilter }
      : {};
    const paidOrderWhere: Prisma.OrderWhereInput = {
      ...orderWhere,
      paymentStatus: PaymentStatus.CAPTURED,
    };

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const startOfMonth = new Date();
    startOfMonth.setDate(1);
    startOfMonth.setHours(0, 0, 0, 0);

    const [
      revenueAgg,
      dailyAgg,
      monthlyAgg,
      totalOrders,
      pendingOrders,
      deliveredOrders,
      customerCount,
      bestSellingItems,
      paidOrderItemsWithMeta,
      inventories,
    ] = await Promise.all([
      prisma.order.aggregate({
        where: paidOrderWhere,
        _sum: { grandTotal: true },
        _avg: { grandTotal: true },
        _count: { id: true },
      }),
      prisma.order.aggregate({
        where: {
          paymentStatus: PaymentStatus.CAPTURED,
          placedAt: { gte: startOfToday },
        },
        _sum: { grandTotal: true },
        _count: { id: true },
      }),
      prisma.order.aggregate({
        where: {
          paymentStatus: PaymentStatus.CAPTURED,
          placedAt: { gte: startOfMonth },
        },
        _sum: { grandTotal: true },
        _count: { id: true },
      }),
      prisma.order.count({ where: orderWhere }),
      prisma.order.count({
        where: { ...orderWhere, status: OrderStatus.PENDING },
      }),
      prisma.order.count({
        where: { ...orderWhere, status: OrderStatus.DELIVERED },
      }),
      prisma.user.count({
        where: {
          roles: { some: { role: { name: "CUSTOMER" } } },
        },
      }),
      prisma.orderItem.groupBy({
        by: ["productId", "productName", "sku"],
        where: { order: paidOrderWhere },
        _sum: { quantity: true, totalPrice: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 10,
      }),
      prisma.orderItem.findMany({
        where: { order: paidOrderWhere },
        select: {
          quantity: true,
          totalPrice: true,
          product: {
            select: {
              brand: { select: { id: true, name: true, slug: true } },
              categories: {
                select: {
                  category: { select: { id: true, name: true, slug: true } },
                },
              },
            },
          },
        },
      }),
      prisma.inventory.findMany({
        include: {
          variant: {
            select: {
              id: true,
              sku: true,
              name: true,
              product: { select: { name: true } },
            },
          },
        },
      }),
    ]);

    const categoryStats = new Map<
      string,
      { id: string; name: string; unitsSold: number; revenue: number }
    >();
    const brandStats = new Map<
      string,
      { id: string; name: string; unitsSold: number; revenue: number }
    >();

    for (const item of paidOrderItemsWithMeta) {
      const lineRevenue = Number(item.totalPrice);
      const brand = item.product?.brand;
      if (brand) {
        const curr = brandStats.get(brand.id) ?? {
          id: brand.id,
          name: brand.name,
          unitsSold: 0,
          revenue: 0,
        };
        curr.unitsSold += item.quantity;
        curr.revenue += lineRevenue;
        brandStats.set(brand.id, curr);
      }

      for (const pc of item.product?.categories ?? []) {
        const cat = pc.category;
        const curr = categoryStats.get(cat.id) ?? {
          id: cat.id,
          name: cat.name,
          unitsSold: 0,
          revenue: 0,
        };
        curr.unitsSold += item.quantity;
        curr.revenue += lineRevenue;
        categoryStats.set(cat.id, curr);
      }
    }

    const lowStockItems = inventories
      .map((inv) => ({
        id: inv.id,
        variantId: inv.variantId,
        sku: inv.variant.sku,
        productName: inv.variant.product.name,
        variantName: inv.variant.name,
        availableStock: Math.max(0, inv.quantityOnHand - inv.quantityReserved),
        reorderLevel: inv.reorderLevel,
      }))
      .filter((i) => i.availableStock <= i.reorderLevel);

    const [
      categoryCount,
      activeCategoryCount,
      productCount,
      activeProductCount,
      draftProductCount,
      reviewCount,
      pendingReviewCount,
      ratingAgg,
      brandCount,
      activeBrandCount,
    ] = await Promise.all([
      prisma.category.count(),
      prisma.category.count({ where: { isActive: true } }),
      prisma.product.count(),
      prisma.product.count({ where: { status: "ACTIVE" } }),
      prisma.product.count({ where: { status: "DRAFT" } }),
      prisma.review.count(),
      prisma.review.count({ where: { status: "PENDING" } }),
      prisma.review.aggregate({ where: { status: "APPROVED" }, _avg: { rating: true } }),
      prisma.brand.count(),
      prisma.brand.count({ where: { isActive: true } }),
    ]);

    return {
      /** Catalog size for the dashboard's catalog row */
      catalog: {
        categories: { total: categoryCount, active: activeCategoryCount },
        products: { total: productCount, active: activeProductCount, draft: draftProductCount },
        reviews: {
          total: reviewCount,
          pending: pendingReviewCount,
          averageRating: Number(ratingAgg._avg.rating ?? 0).toFixed(1),
        },
        brands: { total: brandCount, active: activeBrandCount },
      },
      totalRevenue: Number(revenueAgg._sum.grandTotal ?? 0).toFixed(2),
      averageOrderValue: Number(revenueAgg._avg.grandTotal ?? 0).toFixed(2),
      /** Paid (captured) orders that Total Revenue and Average Order Value are based on */
      paidOrders: revenueAgg._count.id,
      dailySales: {
        amount: Number(dailyAgg._sum.grandTotal ?? 0).toFixed(2),
        orders: dailyAgg._count.id,
      },
      monthlySales: {
        amount: Number(monthlyAgg._sum.grandTotal ?? 0).toFixed(2),
        orders: monthlyAgg._count.id,
      },
      totalOrders,
      pendingOrders,
      deliveredOrders,
      customers: customerCount,
      bestSellingProducts: bestSellingItems.map((b) => ({
        productId: b.productId,
        productName: b.productName,
        sku: b.sku,
        unitsSold: b._sum.quantity ?? 0,
        revenue: Number(b._sum.totalPrice ?? 0).toFixed(2),
      })),
      bestSellingCategories: Array.from(categoryStats.values())
        .sort((a, b) => b.unitsSold - a.unitsSold)
        .slice(0, 10)
        .map((c) => ({ ...c, revenue: c.revenue.toFixed(2) })),
      topBrands: Array.from(brandStats.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10)
        .map((b) => ({ ...b, revenue: b.revenue.toFixed(2) })),
      lowStock: lowStockItems,
    };
  },
};
