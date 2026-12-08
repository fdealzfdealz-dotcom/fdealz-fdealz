import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { prisma } from "../src/config/prisma";
import { emailTemplates } from "../src/modules/notifications/email.templates";
import { notificationService } from "../src/modules/notifications/notification.service";

const app = createApp();

vi.mock("../src/config/prisma", () => ({
  prisma: {
    notification: {
      create: vi.fn(),
    },
    cMSPage: {
      findMany: vi.fn(),
      findFirst: vi.fn(),
    },
    storeSetting: {
      findMany: vi.fn(),
    },
  },
}));

describe("Phase 17 – Email Templates & Notification Service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders all 9 reusable transactional email templates with escaped HTML", () => {
    const reg = emailTemplates.registration({ name: "<Alice>" });
    expect(reg.subject).toContain("Welcome");
    expect(reg.html).toContain("&lt;Alice&gt;");

    const order = emailTemplates.orderConfirmation({
      customerName: "Ravi",
      orderNumber: "ORD-1001",
      totalAmount: 1499.5,
      paymentMethod: "RAZORPAY",
    });
    expect(order.subject).toContain("ORD-1001");
    expect(order.text).toContain("INR 1499.50");

    const payOk = emailTemplates.paymentSuccess({
      customerName: "Ravi",
      orderNumber: "ORD-1001",
      amount: 1499.5,
      paymentId: "pay_123",
    });
    expect(payOk.html).toContain("pay_123");

    const payFail = emailTemplates.paymentFailure({
      customerName: "Ravi",
      orderNumber: "ORD-1001",
      reason: "Insufficient funds",
    });
    expect(payFail.text).toContain("Insufficient funds");

    const shipped = emailTemplates.orderShipped({
      customerName: "Ravi",
      orderNumber: "ORD-1001",
      courierName: "Delhivery",
      awbCode: "AWB998877",
    });
    expect(shipped.html).toContain("AWB998877");

    const delivery = emailTemplates.deliveryUpdate({
      customerName: "Ravi",
      orderNumber: "ORD-1001",
      status: "DELIVERED",
    });
    expect(delivery.subject).toContain("DELIVERED");

    const cancelled = emailTemplates.orderCancelled({
      customerName: "Ravi",
      orderNumber: "ORD-1001",
      reason: "Customer requested",
    });
    expect(cancelled.text).toContain("Customer requested");

    const ret = emailTemplates.returnStatus({
      customerName: "Ravi",
      orderNumber: "ORD-1001",
      status: "APPROVED",
      notes: "Pickup scheduled",
    });
    expect(ret.html).toContain("APPROVED");

    const ref = emailTemplates.refundStatus({
      customerName: "Ravi",
      orderNumber: "ORD-1001",
      amount: 500,
      status: "SUCCEEDED",
    });
    expect(ref.text).toContain("INR 500.00");
  });

  it("persists in-app Notification and dispatches email via Nodemailer", async () => {
    vi.mocked(prisma.notification.create).mockResolvedValueOnce({ id: "notif-1" } as never);

    const result = await notificationService.sendOrderConfirmation({
      userId: "user-1",
      email: "customer@example.com",
      customerName: "Ravi",
      orderNumber: "ORD-2002",
      totalAmount: 2500,
      paymentMethod: "COD",
    });

    expect(result.inAppCreated).toBe(true);
    expect(result.emailSent).toBe(true);
    expect(prisma.notification.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: "user-1",
          type: "ORDER_CONFIRMED",
        }),
      }),
    );
  });

  it("never throws when notification DB persistence fails", async () => {
    vi.mocked(prisma.notification.create).mockRejectedValueOnce(new Error("DB offline"));

    const result = await notificationService.sendPaymentFailure({
      userId: "user-1",
      email: "customer@example.com",
      customerName: "Ravi",
      orderNumber: "ORD-2003",
      reason: "Timeout",
    });

    expect(result.inAppCreated).toBe(false);
    expect(result.emailSent).toBe(true);
  });
});

describe("Phase 17 – Public CMS & SEO Settings API", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("lists published CMS pages at GET /api/v1/cms", async () => {
    vi.mocked(prisma.cMSPage.findMany).mockResolvedValueOnce([
      {
        id: "cms-1",
        title: "About Us",
        slug: "about",
        excerpt: "About our store",
        metaTitle: "About Us | Electrical Ecommerce",
        metaDescription: "Certified electrical parts",
        publishedAt: new Date(),
        updatedAt: new Date(),
      },
    ] as never);

    const res = await request(app).get("/api/v1/cms");
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveLength(1);
    expect(res.body.data[0].slug).toBe("about");
  });

  it("returns a single published CMS page at GET /api/v1/cms/:slug", async () => {
    vi.mocked(prisma.cMSPage.findFirst).mockResolvedValueOnce({
      id: "cms-2",
      title: "Privacy Policy",
      slug: "privacy",
      content: "We respect privacy.",
      isPublished: true,
    } as never);

    const res = await request(app).get("/api/v1/cms/privacy");
    expect(res.status).toBe(200);
    expect(res.body.data.slug).toBe("privacy");
  });

  it("returns 404 for unknown CMS slug", async () => {
    vi.mocked(prisma.cMSPage.findFirst).mockResolvedValueOnce(null);

    const res = await request(app).get("/api/v1/cms/non-existent");
    expect(res.status).toBe(404);
  });

  it("returns public SEO and homepage settings at GET /api/v1/cms/settings/public", async () => {
    vi.mocked(prisma.storeSetting.findMany).mockResolvedValueOnce([
      { key: "seo_default_title", value: "Electrical Ecommerce" },
      { key: "homepage_show_promo", value: true },
    ] as never);

    const res = await request(app).get("/api/v1/cms/settings/public");
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({
      seo_default_title: "Electrical Ecommerce",
      homepage_show_promo: true,
    });
  });
});
