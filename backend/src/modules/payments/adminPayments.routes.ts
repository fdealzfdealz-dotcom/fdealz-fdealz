import {
  PaymentProvider,
  PaymentStatus,
  type Prisma,
} from "@prisma/client";
import { Router, type Request } from "express";
import { prisma } from "../../config/prisma";
import { orderSearchFilter } from "../orders/orderSearch";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import { validate } from "../../middlewares/validate";
import { sendSuccess } from "../../utils/apiResponse";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { paymentController } from "./payments.controller";
import { initiateRefundSchema } from "./payments.validation";

const adminPaymentsRouter = Router();

adminPaymentsRouter.use(
  authenticate,
  authorize("SUPER_ADMIN", "ORDER_MANAGER")
);

interface ReconciliationMeta {
  settlementStatus?: "PENDING" | "SETTLED" | "DISPUTED";
  settlementId?: string;
  gatewayCharges?: number;
  notes?: string;
  reconciledAt?: string;
}

async function getReconciliationsMap(): Promise<Record<string, ReconciliationMeta>> {
  const row = await prisma.storeSetting.findUnique({
    where: { key: "payment_reconciliations" },
  });
  if (!row) return {};
  const val = row.value as unknown;
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      return parsed && typeof parsed === "object"
        ? (parsed as Record<string, ReconciliationMeta>)
        : {};
    } catch {
      return {};
    }
  }
  return val && typeof val === "object"
    ? (val as Record<string, ReconciliationMeta>)
    : {};
}

function buildPaymentWhere(req: Request): Prisma.PaymentWhereInput {
  const conditions: Prisma.PaymentWhereInput[] = [
    { order: { orderNumber: { not: { startsWith: "CHK-" } } } },
  ];

  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  if (search) {
    conditions.push({
      OR: [
        { id: { contains: search } },
        { providerPaymentId: { contains: search } },
        { order: orderSearchFilter(search) },
      ],
    });
  }

  const status = typeof req.query.status === "string" ? req.query.status.trim() : "";
  if (status && Object.values(PaymentStatus).includes(status as PaymentStatus)) {
    conditions.push({ status: status as PaymentStatus });
  }

  const provider = typeof req.query.provider === "string" ? req.query.provider.trim() : "";
  if (provider && Object.values(PaymentProvider).includes(provider as PaymentProvider)) {
    conditions.push({ provider: provider as PaymentProvider });
  }

  const method = typeof req.query.method === "string" ? req.query.method.trim() : "";
  if (method) {
    if (method === "COD") {
      conditions.push({ provider: PaymentProvider.COD });
    } else {
      conditions.push({ method: { contains: method } });
    }
  }

  const startDate = typeof req.query.startDate === "string" ? req.query.startDate : "";
  const endDate = typeof req.query.endDate === "string" ? req.query.endDate : "";
  if (startDate || endDate) {
    conditions.push({
      createdAt: {
        ...(startDate && { gte: new Date(startDate) }),
        ...(endDate && { lte: new Date(endDate) }),
      },
    });
  }

  const minAmount = typeof req.query.minAmount === "string" && req.query.minAmount ? Number(req.query.minAmount) : undefined;
  const maxAmount = typeof req.query.maxAmount === "string" && req.query.maxAmount ? Number(req.query.maxAmount) : undefined;
  if (minAmount !== undefined || maxAmount !== undefined) {
    conditions.push({
      amount: {
        ...(minAmount !== undefined && !Number.isNaN(minAmount) && { gte: String(minAmount) }),
        ...(maxAmount !== undefined && !Number.isNaN(maxAmount) && { lte: String(maxAmount) }),
      },
    });
  }

  return { AND: conditions };
}

function enrichPayment(
  p: {
    id: string;
    provider: PaymentProvider;
    providerPaymentId: string | null;
    status: PaymentStatus;
    amount: Prisma.Decimal;
    currency: string;
    method: string | null;
    rawResponse: Prisma.JsonValue;
    paidAt: Date | null;
    createdAt: Date;
    order: {
      id: string;
      orderNumber: string;
      status: string;
      guestEmail: string | null;
      guestPhone: string | null;
      shippingAddressSnapshot: Prisma.JsonValue;
      user: {
        firstName: string | null;
        lastName: string | null;
        email: string;
        phone: string | null;
      } | null;
    };
    refunds: Array<{
      id: string;
      amount: Prisma.Decimal;
      status: string;
      reason: string | null;
      providerRefundId: string | null;
      createdAt: Date;
    }>;
  },
  reconMap: Record<string, ReconciliationMeta>
) {
  const raw = (p.rawResponse && typeof p.rawResponse === "object"
    ? p.rawResponse
    : {}) as Record<string, unknown>;
  const recon = reconMap[p.id];
  const refundedTotal = p.refunds.reduce((s, r) => s + Number(r.amount), 0);
  const latestRefund = p.refunds[0] ?? null;

  const gatewayCharges =
    recon?.gatewayCharges ??
    (typeof raw.fee === "number" ? raw.fee / 100 : undefined);

  const settlementStatus =
    recon?.settlementStatus ??
    (p.status === PaymentStatus.CAPTURED
      ? "PENDING"
      : p.status === PaymentStatus.REFUNDED
        ? "SETTLED"
        : "PENDING");

  const failedReason =
    p.status === PaymentStatus.FAILED
      ? String(
          raw.error_description ??
            raw.reason ??
            raw.error ??
            "Payment failed or declined by gateway"
        )
      : null;

  const snap = (p.order.shippingAddressSnapshot ?? {}) as Record<string, string>;
  const customerName =
    snap.fullName ??
    ([p.order.user?.firstName, p.order.user?.lastName].filter(Boolean).join(" ") ||
      p.order.user?.email ||
      p.order.guestEmail ||
      "Customer");

  return {
    ...p,
    gatewayReferenceId:
      p.providerPaymentId ??
      (typeof raw.razorpayOrderId === "string" ? raw.razorpayOrderId : null),
    displayMethod:
      p.method ??
      (p.provider === PaymentProvider.COD ? "Cash on Delivery" : p.provider),
    refundedTotal: refundedTotal.toFixed(2),
    latestRefundStatus: latestRefund?.status ?? null,
    gatewayCharges: gatewayCharges !== undefined ? gatewayCharges.toFixed(2) : null,
    settlementStatus,
    settlementId: recon?.settlementId ?? null,
    reconciliationNotes: recon?.notes ?? null,
    failedReason,
    customer: {
      name: customerName,
      email: p.order.user?.email ?? p.order.guestEmail ?? null,
      phone: snap.mobile ?? p.order.user?.phone ?? p.order.guestPhone ?? null,
    },
  };
}

adminPaymentsRouter.get(
  "/summary",
  requirePermission("orders:read"),
  async (_req, res, next) => {
    try {
      const [captured, pending, failed, refundsAgg] = await Promise.all([
        prisma.payment.aggregate({
          where: { status: PaymentStatus.CAPTURED },
          _sum: { amount: true },
          _count: { id: true },
        }),
        prisma.payment.count({ where: { status: PaymentStatus.PENDING } }),
        prisma.payment.count({ where: { status: PaymentStatus.FAILED } }),
        prisma.refund.aggregate({
          _sum: { amount: true },
          _count: { id: true },
        }),
      ]);
      sendSuccess(
        res,
        {
          successfulAmount: Number(captured._sum.amount ?? 0).toFixed(2),
          successfulCount: captured._count.id,
          pendingCount: pending,
          failedCount: failed,
          totalRefunded: Number(refundsAgg._sum.amount ?? 0).toFixed(2),
          refundCount: refundsAgg._count.id,
        },
        "Payment summary fetched"
      );
    } catch (error) {
      next(error);
    }
  }
);

adminPaymentsRouter.get(
  "/export",
  requirePermission("orders:read"),
  async (req, res, next) => {
    try {
      const where = buildPaymentWhere(req);
      const [rows, reconMap] = await Promise.all([
        prisma.payment.findMany({
          where,
          orderBy: { createdAt: "desc" },
          take: 5000,
          include: {
            order: {
              select: {
                id: true,
                orderNumber: true,
                status: true,
                guestEmail: true,
                guestPhone: true,
                shippingAddressSnapshot: true,
                user: {
                  select: {
                    firstName: true,
                    lastName: true,
                    email: true,
                    phone: true,
                  },
                },
              },
            },
            refunds: { orderBy: { createdAt: "desc" } },
          },
        }),
        getReconciliationsMap(),
      ]);

      const enriched = rows.map((r) => enrichPayment(r, reconMap));
      const settlementFilter =
        typeof req.query.settlementStatus === "string"
          ? req.query.settlementStatus
          : "";
      const filtered = settlementFilter
        ? enriched.filter((e) => e.settlementStatus === settlementFilter)
        : enriched;

      const format = req.query.format === "xlsx" ? "xlsx" : "csv";
      const headers = [
        "Transaction ID",
        "Order Number",
        "Customer Name",
        "Customer Email",
        "Gateway",
        "Method",
        "Gateway Ref ID",
        "Amount",
        "Gateway Charges",
        "Refunded Amount",
        "Refund Status",
        "Payment Status",
        "Settlement Status",
        "Settlement ID",
        "Failed Reason",
        "Date",
      ];

      const dataRows = filtered.map((p) => [
        p.id,
        p.order.orderNumber,
        p.customer.name,
        p.customer.email ?? "",
        p.provider,
        p.displayMethod,
        p.gatewayReferenceId ?? "",
        Number(p.amount).toFixed(2),
        p.gatewayCharges ?? "",
        p.refundedTotal,
        p.latestRefundStatus ?? "",
        p.status,
        p.settlementStatus,
        p.settlementId ?? "",
        p.failedReason ?? "",
        p.createdAt.toISOString(),
      ]);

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
        const bodyXml = dataRows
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
          `attachment; filename="fdealz-payments-${new Date().toISOString().slice(0, 10)}.xls"`
        );
        res.status(200).send(`<?xml version="1.0"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
  <Worksheet ss:Name="Payments"><Table><Row>${headerXml}</Row>${bodyXml}</Table></Worksheet>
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
        `attachment; filename="fdealz-payments-${new Date().toISOString().slice(0, 10)}.csv"`
      );
      res.status(200).send(
        [headers.map(escCsv).join(","), ...dataRows.map((r) => r.map(escCsv).join(","))].join("\n")
      );
    } catch (error) {
      next(error);
    }
  }
);

adminPaymentsRouter.get(
  "/",
  requirePermission("orders:read"),
  async (req, res, next) => {
    try {
      const { page, limit, skip } = parsePagination(req.query);
      const where = buildPaymentWhere(req);
      const [rows, total, reconMap] = await Promise.all([
        prisma.payment.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
          include: {
            order: {
              select: {
                id: true,
                orderNumber: true,
                status: true,
                guestEmail: true,
                guestPhone: true,
                shippingAddressSnapshot: true,
                user: {
                  select: {
                    firstName: true,
                    lastName: true,
                    email: true,
                    phone: true,
                  },
                },
              },
            },
            refunds: { orderBy: { createdAt: "desc" } },
          },
        }),
        prisma.payment.count({ where }),
        getReconciliationsMap(),
      ]);

      const enriched = rows.map((r) => enrichPayment(r, reconMap));
      const settlementFilter =
        typeof req.query.settlementStatus === "string"
          ? req.query.settlementStatus
          : "";
      const items = settlementFilter
        ? enriched.filter((e) => e.settlementStatus === settlementFilter)
        : enriched;

      sendSuccess(
        res,
        { items, pagination: buildPaginationMeta(total, page, limit) },
        "Payments fetched"
      );
    } catch (error) {
      next(error);
    }
  }
);

adminPaymentsRouter.post(
  "/:paymentId/reconcile",
  requirePermission("orders:write"),
  async (req, res, next) => {
    try {
      const paymentId = String(req.params.paymentId);
      const map = await getReconciliationsMap();
      map[paymentId] = {
        settlementStatus: req.body.settlementStatus ?? "SETTLED",
        settlementId: req.body.settlementId || undefined,
        gatewayCharges:
          req.body.gatewayCharges !== undefined && req.body.gatewayCharges !== ""
            ? Number(req.body.gatewayCharges)
            : undefined,
        notes: req.body.notes || undefined,
        reconciledAt: new Date().toISOString(),
      };
      await prisma.storeSetting.upsert({
        where: { key: "payment_reconciliations" },
        create: {
          key: "payment_reconciliations",
          value: JSON.stringify(map),
          group: "payments",
        },
        update: { value: JSON.stringify(map) },
      });
      sendSuccess(res, map[paymentId], "Payment reconciliation updated");
    } catch (error) {
      next(error);
    }
  }
);

adminPaymentsRouter.post(
  "/:paymentId/refund",
  requirePermission("orders:write"),
  validate(initiateRefundSchema),
  paymentController.initiateRefund
);

export { adminPaymentsRouter };
