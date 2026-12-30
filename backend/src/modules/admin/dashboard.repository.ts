import { OrderStatus, PaymentStatus, RefundStatus, type Prisma } from "@prisma/client";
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

    const startOfPrevMonth = new Date(startOfMonth);
    startOfPrevMonth.setMonth(startOfPrevMonth.getMonth() - 1);

    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
    fourteenDaysAgo.setHours(0, 0, 0, 0);

    const [
      revenueAgg,
      dailyAgg,
      monthlyAgg,
      prevMonthAgg,
      totalOrders,
      orderStatusGroups,
      refundedOrdersCount,
      returnRequestCount,
      successfulPayments,
      failedPayments,
      refundAgg,
      customerCount,
      newCustomerCount,
      customerOrderCounts,
      recentOrders,
      recentPaidOrdersForChart,
      bestSellingItems,
      paidOrderItemsWithMeta,
      inventories,
    ] = await Promise.all([
      prisma.order.aggregate({
        where: paidOrderWhere,
        _sum: { grandTotal: true, subtotal: true, discountTotal: true, taxTotal: true },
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
      prisma.order.aggregate({
        where: {
          paymentStatus: PaymentStatus.CAPTURED,
          placedAt: { gte: startOfPrevMonth, lt: startOfMonth },
        },
        _sum: { grandTotal: true },
        _count: { id: true },
      }),
      prisma.order.count({ where: orderWhere }),
      prisma.order.groupBy({
        by: ["status"],
        where: orderWhere,
        _count: { id: true },
      }),
      prisma.order.count({
        where: {
          ...orderWhere,
          paymentStatus: {
            in: [PaymentStatus.REFUNDED, PaymentStatus.PARTIALLY_REFUNDED],
          },
        },
      }),
      prisma.returnRequest.count(),
      prisma.payment.count({ where: { status: PaymentStatus.CAPTURED } }),
      prisma.payment.count({ where: { status: PaymentStatus.FAILED } }),
      prisma.refund.aggregate({
        where: { status: RefundStatus.SUCCEEDED },
        _sum: { amount: true },
      }),
      prisma.user.count({
        where: {
          roles: { some: { role: { name: "CUSTOMER" } } },
        },
      }),
      prisma.user.count({
        where: {
          roles: { some: { role: { name: "CUSTOMER" } } },
          createdAt: { gte: thirtyDaysAgo },
        },
      }),
      prisma.order.groupBy({
        by: ["userId"],
        where: { userId: { not: null } },
        _count: { id: true },
      }),
      prisma.order.findMany({
        where: orderWhere,
        orderBy: { placedAt: "desc" },
        take: 6,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          paymentStatus: true,
          grandTotal: true,
          placedAt: true,
          guestEmail: true,
          user: { select: { firstName: true, lastName: true, email: true } },
        },
      }),
      prisma.order.findMany({
        where: {
          paymentStatus: PaymentStatus.CAPTURED,
          placedAt: { gte: fourteenDaysAgo },
        },
        select: { placedAt: true, grandTotal: true },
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

    const statusCounts = new Map<OrderStatus, number>();
    for (const row of orderStatusGroups) {
      statusCounts.set(row.status, row._count.id);
    }
    const pendingOrders = statusCounts.get(OrderStatus.PENDING) ?? 0;
    const confirmedOrders =
      (statusCounts.get(OrderStatus.CONFIRMED) ?? 0) +
      (statusCounts.get(OrderStatus.PROCESSING) ?? 0) +
      (statusCounts.get(OrderStatus.PACKED) ?? 0);
    const shippedOrders =
      (statusCounts.get(OrderStatus.SHIPPED) ?? 0) +
      (statusCounts.get(OrderStatus.OUT_FOR_DELIVERY) ?? 0);
    const deliveredOrders = statusCounts.get(OrderStatus.DELIVERED) ?? 0;
    const cancelledOrders = statusCounts.get(OrderStatus.CANCELLED) ?? 0;
    const returnedOrders = returnRequestCount;

    const returningCustomers = customerOrderCounts.filter(
      (c) => c._count.id >= 2
    ).length;

    const chartBuckets = new Map<string, { revenue: number; orders: number }>();
    for (let i = 0; i < 14; i++) {
      const d = new Date(fourteenDaysAgo);
      d.setDate(fourteenDaysAgo.getDate() + i);
      chartBuckets.set(d.toISOString().slice(0, 10), { revenue: 0, orders: 0 });
    }
    for (const o of recentPaidOrdersForChart) {
      const key = o.placedAt.toISOString().slice(0, 10);
      const bucket = chartBuckets.get(key);
      if (bucket) {
        bucket.revenue += Number(o.grandTotal);
        bucket.orders += 1;
      }
    }
    const salesTrend = Array.from(chartBuckets.entries()).map(([date, val]) => ({
      date,
      label: new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
      }),
      revenue: Number(val.revenue.toFixed(2)),
      orders: val.orders,
    }));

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

    const mappedInventories = inventories.map((inv) => ({
      id: inv.id,
      variantId: inv.variantId,
      sku: inv.variant.sku,
      productName: inv.variant.product.name,
      variantName: inv.variant.name,
      availableStock: Math.max(0, inv.quantityOnHand - inv.quantityReserved),
      reorderLevel: inv.reorderLevel,
    }));
    const outOfStockCount = mappedInventories.filter(
      (i) => i.availableStock === 0
    ).length;
    const lowStockOnlyCount = mappedInventories.filter(
      (i) => i.availableStock > 0 && i.availableStock <= i.reorderLevel
    ).length;
    const lowStockItems = mappedInventories.filter(
      (i) => i.availableStock <= i.reorderLevel
    );

    const totalRevenueNum = Number(revenueAgg._sum.grandTotal ?? 0);
    const totalSalesNum = Number(revenueAgg._sum.subtotal ?? 0);
    const totalDiscountsNum = Number(revenueAgg._sum.discountTotal ?? 0);
    const totalTaxNum = Number(revenueAgg._sum.taxTotal ?? 0);
    const totalRefundsNum = Number(refundAgg._sum?.amount ?? 0);
    const netRevenueNum = Math.max(0, totalRevenueNum - totalRefundsNum);
    const netProfitNum = Math.max(
      0,
      totalSalesNum - totalDiscountsNum - totalRefundsNum
    );
    const currMonthNum = Number(monthlyAgg._sum.grandTotal ?? 0);
    const prevMonthNum = Number(prevMonthAgg._sum.grandTotal ?? 0);
    const salesGrowthPercent =
      prevMonthNum > 0
        ? Number((((currMonthNum - prevMonthNum) / prevMonthNum) * 100).toFixed(1))
        : currMonthNum > 0
          ? 100
          : 0;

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
      totalRevenue: totalRevenueNum.toFixed(2),
      totalSales: totalSalesNum.toFixed(2),
      totalDiscounts: totalDiscountsNum.toFixed(2),
      totalTax: totalTaxNum.toFixed(2),
      totalRefunds: totalRefundsNum.toFixed(2),
      netRevenue: netRevenueNum.toFixed(2),
      estimatedProfit: netProfitNum.toFixed(2),
      salesGrowthPercent,
      averageOrderValue: Number(revenueAgg._avg.grandTotal ?? 0).toFixed(2),
      /** Paid (captured) orders that Total Revenue and Average Order Value are based on */
      paidOrders: revenueAgg._count.id,
      dailySales: {
        amount: Number(dailyAgg._sum.grandTotal ?? 0).toFixed(2),
        orders: dailyAgg._count.id,
      },
      monthlySales: {
        amount: currMonthNum.toFixed(2),
        orders: monthlyAgg._count.id,
        previousAmount: prevMonthNum.toFixed(2),
      },
      totalOrders,
      pendingOrders,
      confirmedOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      returnedOrders,
      refundedOrders: refundedOrdersCount,
      successfulPayments,
      failedPayments,
      customers: customerCount,
      newCustomers: newCustomerCount,
      returningCustomers,
      lowStockCount: lowStockOnlyCount,
      outOfStockCount,
      salesTrend,
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        paymentStatus: o.paymentStatus,
        grandTotal: Number(o.grandTotal).toFixed(2),
        placedAt: o.placedAt.toISOString(),
        customerName:
          [o.user?.firstName, o.user?.lastName].filter(Boolean).join(" ") ||
          o.user?.email ||
          o.guestEmail ||
          "Customer",
      })),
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
