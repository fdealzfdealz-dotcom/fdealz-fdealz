import {
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  RefundStatus,
  type Prisma,
} from "@prisma/client";
import { prisma } from "../../config/prisma";

export type ReportType =
  | "daily"
  | "weekly"
  | "monthly"
  | "yearly"
  | "custom"
  | "product"
  | "category"
  | "customer"
  | "location"
  | "payment"
  | "order"
  | "inventory"
  | "coupon"
  | "tax"
  | "shipping"
  | "cancellation"
  | "return_refund"
  | "revenue"
  | "profit_loss";

export interface ReportQuery {
  reportType?: ReportType;
  startDate?: string;
  endDate?: string;
  product?: string;
  categoryId?: string;
  customer?: string;
  paymentMethod?: PaymentProvider;
  orderStatus?: OrderStatus;
  comparePrevious?: boolean;
}

export interface FinancialSummary {
  grossSales: number;
  totalDiscounts: number;
  totalRefunds: number;
  netSales: number;
  taxCollected: number;
  shippingRevenue: number;
  totalRevenue: number;
  cashCollected: number;
  costOfGoodsSold: number;
  paymentGatewayCharges: number;
  shippingExpenses: number;
  grossProfit: number;
  estimatedNetProfit: number;
  orderCount: number;
  cancelledCount: number;
}

async function getPaymentReconciliations(): Promise<
  Record<string, { gatewayCharges?: number }>
> {
  const row = await prisma.storeSetting.findUnique({
    where: { key: "payment_reconciliations" },
  });
  if (!row) return {};
  const val = row.value as unknown;
  if (typeof val === "string") {
    try {
      return JSON.parse(val) as Record<string, { gatewayCharges?: number }>;
    } catch {
      return {};
    }
  }
  return (val && typeof val === "object"
    ? val
    : {}) as Record<string, { gatewayCharges?: number }>;
}

function buildOrderWhere(
  query: ReportQuery,
  start?: Date,
  end?: Date,
  includeCancelled = false
): Prisma.OrderWhereInput {
  const conditions: Prisma.OrderWhereInput[] = [
    { orderNumber: { not: { startsWith: "CHK-" } } },
  ];

  if (!includeCancelled && !query.orderStatus) {
    conditions.push({ status: { not: OrderStatus.CANCELLED } });
  }
  if (query.orderStatus) {
    conditions.push({ status: query.orderStatus });
  }
  if (start || end) {
    conditions.push({
      placedAt: {
        ...(start && { gte: start }),
        ...(end && { lte: end }),
      },
    });
  }
  if (query.paymentMethod) {
    conditions.push({
      payments: { some: { provider: query.paymentMethod } },
    });
  }
  if (query.product?.trim()) {
    const p = query.product.trim();
    conditions.push({
      items: {
        some: {
          OR: [
            { productName: { contains: p } },
            { sku: { contains: p } },
          ],
        },
      },
    });
  }
  if (query.categoryId?.trim()) {
    conditions.push({
      items: {
        some: {
          product: { categories: { some: { categoryId: query.categoryId.trim() } } },
        },
      },
    });
  }
  if (query.customer?.trim()) {
    const c = query.customer.trim();
    conditions.push({
      OR: [
        { user: { email: { contains: c } } },
        { user: { firstName: { contains: c } } },
        { user: { lastName: { contains: c } } },
        { guestEmail: { contains: c } },
      ],
    });
  }
  return { AND: conditions };
}

async function computeFinancialSummary(
  query: ReportQuery,
  start?: Date,
  end?: Date
): Promise<FinancialSummary> {
  const activeWhere = buildOrderWhere(query, start, end, false);
  const cancelledWhere = buildOrderWhere(
    { ...query, orderStatus: OrderStatus.CANCELLED },
    start,
    end,
    true
  );

  const [orders, cancelledCount, refundsAgg, reconMap] = await Promise.all([
    prisma.order.findMany({
      where: activeWhere,
      include: {
        items: {
          include: {
            variant: { select: { costPrice: true } },
            product: { select: { costPrice: true } },
          },
        },
        payments: true,
      },
    }),
    prisma.order.count({ where: cancelledWhere }),
    prisma.refund.aggregate({
      where: {
        status: RefundStatus.SUCCEEDED,
        ...((start || end) && {
          createdAt: {
            ...(start && { gte: start }),
            ...(end && { lte: end }),
          },
        }),
      },
      _sum: { amount: true },
    }),
    getPaymentReconciliations(),
  ]);

  let grossSales = 0;
  let totalDiscounts = 0;
  let taxCollected = 0;
  let shippingRevenue = 0;
  let cashCaptured = 0;
  let costOfGoodsSold = 0;
  let paymentGatewayCharges = 0;

  for (const o of orders) {
    grossSales += Number(o.subtotal);
    totalDiscounts += Number(o.discountTotal);
    taxCollected += Number(o.taxTotal);
    shippingRevenue += Number(o.shippingTotal);

    for (const item of o.items) {
      const unitCost = Number(
        item.variant?.costPrice ?? item.product?.costPrice ?? 0
      );
      costOfGoodsSold += unitCost * item.quantity;
    }

    for (const p of o.payments) {
      if (p.status === PaymentStatus.CAPTURED) {
        cashCaptured += Number(p.amount);
      }
      const recon = reconMap[p.id];
      const raw = (p.rawResponse && typeof p.rawResponse === "object"
        ? p.rawResponse
        : {}) as Record<string, unknown>;
      const fee =
        recon?.gatewayCharges ??
        (typeof raw.fee === "number" ? raw.fee / 100 : 0);
      paymentGatewayCharges += fee;
    }
  }

  const totalRefunds = Number(refundsAgg._sum.amount ?? 0);
  const netSales = Math.max(0, grossSales - totalDiscounts - totalRefunds);
  const totalRevenue = Math.max(0, netSales + taxCollected + shippingRevenue);
  const cashCollected = Math.max(0, cashCaptured - totalRefunds);
  const shippingExpenses = 0;
  const grossProfit = netSales - costOfGoodsSold;
  const estimatedNetProfit =
    grossProfit - paymentGatewayCharges - shippingExpenses;

  return {
    grossSales: Number(grossSales.toFixed(2)),
    totalDiscounts: Number(totalDiscounts.toFixed(2)),
    totalRefunds: Number(totalRefunds.toFixed(2)),
    netSales: Number(netSales.toFixed(2)),
    taxCollected: Number(taxCollected.toFixed(2)),
    shippingRevenue: Number(shippingRevenue.toFixed(2)),
    totalRevenue: Number(totalRevenue.toFixed(2)),
    cashCollected: Number(cashCollected.toFixed(2)),
    costOfGoodsSold: Number(costOfGoodsSold.toFixed(2)),
    paymentGatewayCharges: Number(paymentGatewayCharges.toFixed(2)),
    shippingExpenses,
    grossProfit: Number(grossProfit.toFixed(2)),
    estimatedNetProfit: Number(estimatedNetProfit.toFixed(2)),
    orderCount: orders.length,
    cancelledCount,
  };
}

function pctGrowth(curr: number, prev: number): number {
  if (prev === 0) return curr > 0 ? 100 : 0;
  return Number((((curr - prev) / prev) * 100).toFixed(1));
}

export const reportsService = {
  async generateReport(query: ReportQuery) {
    const reportType: ReportType = query.reportType ?? "daily";
    const end = query.endDate ? new Date(query.endDate) : new Date();
    const start = query.startDate
      ? new Date(query.startDate)
      : new Date(end.getTime() - 29 * 86400000);

    const summary = await computeFinancialSummary(query, start, end);

    let comparison: {
      previous: FinancialSummary;
      growth: Record<string, number>;
    } | null = null;

    if (query.comparePrevious) {
      const span = Math.max(86400000, end.getTime() - start.getTime());
      const prevEnd = new Date(start.getTime() - 1);
      const prevStart = new Date(prevEnd.getTime() - span);
      const previous = await computeFinancialSummary(query, prevStart, prevEnd);
      comparison = {
        previous,
        growth: {
          grossSales: pctGrowth(summary.grossSales, previous.grossSales),
          netSales: pctGrowth(summary.netSales, previous.netSales),
          totalRevenue: pctGrowth(summary.totalRevenue, previous.totalRevenue),
          cashCollected: pctGrowth(summary.cashCollected, previous.cashCollected),
          grossProfit: pctGrowth(summary.grossProfit, previous.grossProfit),
          estimatedNetProfit: pctGrowth(
            summary.estimatedNetProfit,
            previous.estimatedNetProfit
          ),
          orderCount: pctGrowth(summary.orderCount, previous.orderCount),
        },
      };
    }

    const activeWhere = buildOrderWhere(query, start, end, false);

    let columns: string[] = [];
    let rows: Array<Record<string, string | number>> = [];
    let chartSeries: Array<{ label: string; value: number; secondary?: number }> = [];

    if (
      reportType === "daily" ||
      reportType === "weekly" ||
      reportType === "monthly" ||
      reportType === "yearly" ||
      reportType === "custom" ||
      reportType === "revenue" ||
      reportType === "profit_loss"
    ) {
      const orders = await prisma.order.findMany({
        where: activeWhere,
        orderBy: { placedAt: "asc" },
        include: {
          items: {
            include: {
              variant: { select: { costPrice: true } },
              product: { select: { costPrice: true } },
            },
          },
          payments: true,
        },
      });

      const buckets = new Map<
        string,
        {
          label: string;
          orders: number;
          grossSales: number;
          discounts: number;
          tax: number;
          shipping: number;
          cogs: number;
          cashCollected: number;
        }
      >();

      for (const o of orders) {
        const d = o.placedAt;
        let key = d.toISOString().slice(0, 10);
        let label = d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
        if (reportType === "weekly") {
          const wk = new Date(d);
          wk.setDate(d.getDate() - d.getDay());
          key = wk.toISOString().slice(0, 10);
          label = `Wk ${wk.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`;
        } else if (reportType === "monthly") {
          key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
          label = d.toLocaleDateString("en-IN", { month: "short", year: "numeric" });
        } else if (reportType === "yearly") {
          key = String(d.getFullYear());
          label = key;
        }

        const curr = buckets.get(key) ?? {
          label,
          orders: 0,
          grossSales: 0,
          discounts: 0,
          tax: 0,
          shipping: 0,
          cogs: 0,
          cashCollected: 0,
        };
        curr.orders += 1;
        curr.grossSales += Number(o.subtotal);
        curr.discounts += Number(o.discountTotal);
        curr.tax += Number(o.taxTotal);
        curr.shipping += Number(o.shippingTotal);
        for (const it of o.items) {
          curr.cogs +=
            Number(it.variant?.costPrice ?? it.product?.costPrice ?? 0) *
            it.quantity;
        }
        for (const p of o.payments) {
          if (p.status === PaymentStatus.CAPTURED) {
            curr.cashCollected += Number(p.amount);
          }
        }
        buckets.set(key, curr);
      }

      columns = [
        "Period",
        "Orders",
        "Gross Sales",
        "Discounts",
        "Net Sales",
        "GST / Tax",
        "Shipping",
        "COGS",
        "Gross Profit",
        "Cash Collected",
      ];
      rows = Array.from(buckets.values()).map((b) => {
        const net = Math.max(0, b.grossSales - b.discounts);
        const profit = net - b.cogs;
        return {
          Period: b.label,
          Orders: b.orders,
          "Gross Sales": Number(b.grossSales.toFixed(2)),
          Discounts: Number(b.discounts.toFixed(2)),
          "Net Sales": Number(net.toFixed(2)),
          "GST / Tax": Number(b.tax.toFixed(2)),
          Shipping: Number(b.shipping.toFixed(2)),
          COGS: Number(b.cogs.toFixed(2)),
          "Gross Profit": Number(profit.toFixed(2)),
          "Cash Collected": Number(b.cashCollected.toFixed(2)),
        };
      });
      chartSeries = rows.map((r) => ({
        label: String(r.Period),
        value: Number(
          reportType === "profit_loss" ? r["Gross Profit"] : r["Net Sales"]
        ),
        secondary: Number(r.Orders),
      }));
    } else if (reportType === "product") {
      const items = await prisma.orderItem.findMany({
        where: { order: activeWhere },
        include: {
          variant: { select: { costPrice: true } },
          product: { select: { costPrice: true } },
        },
      });
      const map = new Map<
        string,
        { sku: string; name: string; units: number; revenue: number; tax: number; cogs: number }
      >();
      for (const it of items) {
        const key = it.sku;
        const curr = map.get(key) ?? {
          sku: it.sku,
          name: it.productName,
          units: 0,
          revenue: 0,
          tax: 0,
          cogs: 0,
        };
        curr.units += it.quantity;
        curr.revenue += Number(it.totalPrice);
        curr.tax += Number(it.taxAmount);
        curr.cogs +=
          Number(it.variant?.costPrice ?? it.product?.costPrice ?? 0) *
          it.quantity;
        map.set(key, curr);
      }
      columns = ["SKU", "Product", "Units Sold", "Revenue", "Tax", "COGS", "Gross Profit"];
      rows = Array.from(map.values())
        .sort((a, b) => b.revenue - a.revenue)
        .map((m) => ({
          SKU: m.sku,
          Product: m.name,
          "Units Sold": m.units,
          Revenue: Number(m.revenue.toFixed(2)),
          Tax: Number(m.tax.toFixed(2)),
          COGS: Number(m.cogs.toFixed(2)),
          "Gross Profit": Number((m.revenue - m.cogs).toFixed(2)),
        }));
      chartSeries = rows.slice(0, 10).map((r) => ({
        label: String(r.Product).slice(0, 18),
        value: Number(r.Revenue),
      }));
    } else if (reportType === "category") {
      const items = await prisma.orderItem.findMany({
        where: { order: activeWhere },
        include: {
          product: {
            select: {
              categories: { select: { category: { select: { id: true, name: true } } } },
            },
          },
        },
      });
      const map = new Map<string, { name: string; units: number; revenue: number }>();
      for (const it of items) {
        for (const pc of it.product?.categories ?? []) {
          const curr = map.get(pc.category.id) ?? {
            name: pc.category.name,
            units: 0,
            revenue: 0,
          };
          curr.units += it.quantity;
          curr.revenue += Number(it.totalPrice);
          map.set(pc.category.id, curr);
        }
      }
      columns = ["Category", "Units Sold", "Revenue"];
      rows = Array.from(map.values())
        .sort((a, b) => b.revenue - a.revenue)
        .map((m) => ({
          Category: m.name,
          "Units Sold": m.units,
          Revenue: Number(m.revenue.toFixed(2)),
        }));
      chartSeries = rows.slice(0, 10).map((r) => ({
        label: String(r.Category).slice(0, 18),
        value: Number(r.Revenue),
      }));
    } else if (reportType === "customer") {
      const orders = await prisma.order.findMany({
        where: activeWhere,
        include: {
          user: { select: { email: true, firstName: true, lastName: true } },
        },
      });
      const map = new Map<
        string,
        { name: string; email: string; orders: number; spent: number; lastDate: Date }
      >();
      for (const o of orders) {
        const snap = (o.shippingAddressSnapshot ?? {}) as Record<string, string>;
        const email = o.user?.email ?? o.guestEmail ?? "guest";
        const name =
          snap.fullName ??
          ([o.user?.firstName, o.user?.lastName].filter(Boolean).join(" ") || email);
        const curr = map.get(email) ?? {
          name,
          email,
          orders: 0,
          spent: 0,
          lastDate: o.placedAt,
        };
        curr.orders += 1;
        curr.spent += Number(o.grandTotal);
        if (o.placedAt > curr.lastDate) curr.lastDate = o.placedAt;
        map.set(email, curr);
      }
      columns = ["Customer", "Email", "Orders", "Total Spent", "AOV", "Last Order"];
      rows = Array.from(map.values())
        .sort((a, b) => b.spent - a.spent)
        .map((m) => ({
          Customer: m.name,
          Email: m.email,
          Orders: m.orders,
          "Total Spent": Number(m.spent.toFixed(2)),
          AOV: Number((m.spent / m.orders).toFixed(2)),
          "Last Order": m.lastDate.toISOString().slice(0, 10),
        }));
      chartSeries = rows.slice(0, 10).map((r) => ({
        label: String(r.Customer).slice(0, 16),
        value: Number(r["Total Spent"]),
      }));
    } else if (reportType === "location") {
      const orders = await prisma.order.findMany({
        where: activeWhere,
        select: { shippingAddressSnapshot: true, grandTotal: true },
      });
      const map = new Map<string, { state: string; city: string; orders: number; revenue: number }>();
      for (const o of orders) {
        const snap = (o.shippingAddressSnapshot ?? {}) as Record<string, string>;
        const state = snap.state || "Unknown";
        const city = snap.city || "Unknown";
        const key = `${state}|${city}`;
        const curr = map.get(key) ?? { state, city, orders: 0, revenue: 0 };
        curr.orders += 1;
        curr.revenue += Number(o.grandTotal);
        map.set(key, curr);
      }
      columns = ["State", "City", "Orders", "Revenue"];
      rows = Array.from(map.values())
        .sort((a, b) => b.revenue - a.revenue)
        .map((m) => ({
          State: m.state,
          City: m.city,
          Orders: m.orders,
          Revenue: Number(m.revenue.toFixed(2)),
        }));
      chartSeries = rows.slice(0, 10).map((r) => ({
        label: String(r.City),
        value: Number(r.Revenue),
      }));
    } else if (reportType === "payment") {
      const payments = await prisma.payment.findMany({
        where: {
          order: activeWhere,
        },
        include: { refunds: true },
      });
      const map = new Map<
        string,
        { gateway: string; method: string; total: number; captured: number; failed: number; refunded: number }
      >();
      for (const p of payments) {
        const key = `${p.provider}|${p.method ?? p.provider}`;
        const curr = map.get(key) ?? {
          gateway: p.provider,
          method: p.method ?? p.provider,
          total: 0,
          captured: 0,
          failed: 0,
          refunded: 0,
        };
        curr.total += 1;
        if (p.status === PaymentStatus.CAPTURED) curr.captured += Number(p.amount);
        if (p.status === PaymentStatus.FAILED) curr.failed += 1;
        curr.refunded += p.refunds.reduce((s, r) => s + Number(r.amount), 0);
        map.set(key, curr);
      }
      columns = ["Gateway", "Method", "Transactions", "Captured Amount", "Failed Count", "Refunded"];
      rows = Array.from(map.values()).map((m) => ({
        Gateway: m.gateway,
        Method: m.method,
        Transactions: m.total,
        "Captured Amount": Number(m.captured.toFixed(2)),
        "Failed Count": m.failed,
        Refunded: Number(m.refunded.toFixed(2)),
      }));
      chartSeries = rows.map((r) => ({
        label: String(r.Method),
        value: Number(r["Captured Amount"]),
      }));
    } else if (reportType === "order" || reportType === "tax" || reportType === "cancellation") {
      const where =
        reportType === "cancellation"
          ? buildOrderWhere({ ...query, orderStatus: OrderStatus.CANCELLED }, start, end, true)
          : activeWhere;
      const orders = await prisma.order.findMany({
        where,
        orderBy: { placedAt: "desc" },
        take: 500,
        include: {
          user: { select: { email: true } },
          statusHistory: { orderBy: { createdAt: "desc" }, take: 1 },
        },
      });
      if (reportType === "tax") {
        columns = ["Order #", "Date", "Taxable Subtotal", "GST Collected", "Shipping", "Grand Total"];
        rows = orders.map((o) => ({
          "Order #": o.orderNumber,
          Date: o.placedAt.toISOString().slice(0, 10),
          "Taxable Subtotal": Number(o.subtotal).toFixed(2),
          "GST Collected": Number(o.taxTotal).toFixed(2),
          Shipping: Number(o.shippingTotal).toFixed(2),
          "Grand Total": Number(o.grandTotal).toFixed(2),
        }));
        chartSeries = rows.slice(0, 14).map((r) => ({
          label: String(r["Order #"]),
          value: Number(r["GST Collected"]),
        }));
      } else if (reportType === "cancellation") {
        columns = ["Order #", "Date", "Customer", "Amount", "Reason"];
        rows = orders.map((o) => ({
          "Order #": o.orderNumber,
          Date: o.placedAt.toISOString().slice(0, 10),
          Customer: o.user?.email ?? o.guestEmail ?? "Guest",
          Amount: Number(o.grandTotal).toFixed(2),
          Reason: o.statusHistory[0]?.comment ?? "Cancelled",
        }));
        chartSeries = rows.slice(0, 10).map((r) => ({
          label: String(r["Order #"]),
          value: Number(r.Amount),
        }));
      } else {
        columns = ["Order #", "Date", "Customer", "Status", "Payment", "Subtotal", "Discount", "GST", "Shipping", "Total"];
        rows = orders.map((o) => ({
          "Order #": o.orderNumber,
          Date: o.placedAt.toISOString().slice(0, 10),
          Customer: o.user?.email ?? o.guestEmail ?? "Guest",
          Status: o.status,
          Payment: o.paymentStatus,
          Subtotal: Number(o.subtotal).toFixed(2),
          Discount: Number(o.discountTotal).toFixed(2),
          GST: Number(o.taxTotal).toFixed(2),
          Shipping: Number(o.shippingTotal).toFixed(2),
          Total: Number(o.grandTotal).toFixed(2),
        }));
        chartSeries = rows.slice(0, 14).map((r) => ({
          label: String(r["Order #"]),
          value: Number(r.Total),
        }));
      }
    } else if (reportType === "inventory") {
      const invs = await prisma.inventory.findMany({
        include: {
          variant: {
            select: {
              sku: true,
              name: true,
              costPrice: true,
              product: { select: { name: true, costPrice: true } },
            },
          },
        },
      });
      columns = ["SKU", "Product", "Variant", "On Hand", "Reserved", "Available", "Unit Cost", "Valuation"];
      rows = invs.map((i) => {
        const avail = Math.max(0, i.quantityOnHand - i.quantityReserved);
        const cost = Number(i.variant.costPrice ?? i.variant.product.costPrice ?? 0);
        return {
          SKU: i.variant.sku,
          Product: i.variant.product.name,
          Variant: i.variant.name,
          "On Hand": i.quantityOnHand,
          Reserved: i.quantityReserved,
          Available: avail,
          "Unit Cost": Number(cost.toFixed(2)),
          Valuation: Number((i.quantityOnHand * cost).toFixed(2)),
        };
      });
      chartSeries = rows.slice(0, 12).map((r) => ({
        label: String(r.SKU),
        value: Number(r.Available),
      }));
    } else if (reportType === "coupon") {
      const orders = await prisma.order.findMany({
        where: { ...activeWhere, couponCode: { not: null } },
        select: { couponCode: true, discountTotal: true, grandTotal: true },
      });
      const map = new Map<string, { code: string; uses: number; discount: number; revenue: number }>();
      for (const o of orders) {
        const code = o.couponCode ?? "";
        const curr = map.get(code) ?? { code, uses: 0, discount: 0, revenue: 0 };
        curr.uses += 1;
        curr.discount += Number(o.discountTotal);
        curr.revenue += Number(o.grandTotal);
        map.set(code, curr);
      }
      columns = ["Coupon Code", "Orders Used", "Discount Utilized", "Generated Revenue"];
      rows = Array.from(map.values()).map((m) => ({
        "Coupon Code": m.code,
        "Orders Used": m.uses,
        "Discount Utilized": Number(m.discount.toFixed(2)),
        "Generated Revenue": Number(m.revenue.toFixed(2)),
      }));
      chartSeries = rows.map((r) => ({
        label: String(r["Coupon Code"]),
        value: Number(r["Generated Revenue"]),
      }));
    } else if (reportType === "shipping") {
      const shipments = await prisma.shipment.findMany({
        where: { order: activeWhere },
        include: { order: { select: { shippingTotal: true } } },
      });
      const map = new Map<string, { carrier: string; count: number; delivered: number; shippingRev: number }>();
      for (const s of shipments) {
        const curr = map.get(s.carrier) ?? {
          carrier: s.carrier,
          count: 0,
          delivered: 0,
          shippingRev: 0,
        };
        curr.count += 1;
        if (s.status === "DELIVERED") curr.delivered += 1;
        curr.shippingRev += Number(s.order.shippingTotal);
        map.set(s.carrier, curr);
      }
      columns = ["Carrier", "Shipments", "Delivered", "Shipping Revenue"];
      rows = Array.from(map.values()).map((m) => ({
        Carrier: m.carrier,
        Shipments: m.count,
        Delivered: m.delivered,
        "Shipping Revenue": Number(m.shippingRev.toFixed(2)),
      }));
      chartSeries = rows.map((r) => ({
        label: String(r.Carrier),
        value: Number(r.Shipments),
      }));
    } else if (reportType === "return_refund") {
      const returns = await prisma.returnRequest.findMany({
        where: {
          requestedAt: { gte: start, lte: end },
        },
        include: {
          order: { select: { orderNumber: true } },
          refunds: true,
        },
      });
      columns = ["Return #", "Order #", "Status", "Reason", "Refund Amount", "Date"];
      rows = returns.map((r) => ({
        "Return #": r.returnNumber,
        "Order #": r.order.orderNumber,
        Status: r.status,
        Reason: r.reason,
        "Refund Amount": Number(
          r.refunds.reduce((s, rf) => s + Number(rf.amount), 0).toFixed(2)
        ),
        Date: r.requestedAt.toISOString().slice(0, 10),
      }));
      chartSeries = rows.slice(0, 10).map((r) => ({
        label: String(r["Return #"]),
        value: Number(r["Refund Amount"]),
      }));
    }

    return {
      reportType,
      range: { start: start.toISOString(), end: end.toISOString() },
      summary,
      comparison,
      columns,
      rows,
      chartSeries,
    };
  },

  async exportReport(query: ReportQuery, format: "csv" | "xlsx") {
    const data = await this.generateReport(query);
    const { columns, rows, reportType } = data;

    if (format === "xlsx") {
      const escXml = (v: unknown) =>
        String(v ?? "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;")
          .replace(/"/g, "&quot;");
      const headerXml = columns
        .map((h) => `<Cell><Data ss:Type="String">${escXml(h)}</Data></Cell>`)
        .join("");
      const bodyXml = rows
        .map(
          (r) =>
            `<Row>${columns
              .map((col) => `<Cell><Data ss:Type="String">${escXml(r[col])}</Data></Cell>`)
              .join("")}</Row>`
        )
        .join("");
      return {
        content: `<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Report"><Table><Row>${headerXml}</Row>${bodyXml}</Table></Worksheet>
</Workbook>`,
        contentType: "application/vnd.ms-excel; charset=utf-8",
        filename: `fdealz-${reportType}-report-${new Date().toISOString().slice(0, 10)}.xls`,
      };
    }

    const escCsv = (v: unknown) => {
      const s = String(v ?? "");
      return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
    };
    return {
      content: [
        columns.map(escCsv).join(","),
        ...rows.map((r) => columns.map((col) => escCsv(r[col])).join(",")),
      ].join("\n"),
      contentType: "text/csv; charset=utf-8",
      filename: `fdealz-${reportType}-report-${new Date().toISOString().slice(0, 10)}.csv`,
    };
  },
};
