import { OrderStatus, ShipmentStatus } from "@prisma/client";
import jwt from "jsonwebtoken";
import request from "supertest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import { clearShiprocketTokenCache } from "../src/modules/shiprocket/shiprocket.client";
import { shiprocketRepository } from "../src/modules/shiprocket/shiprocket.repository";

vi.mock("../src/utils/transaction", () => ({
  withTransaction: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn({})),
}));

vi.mock("../src/modules/shiprocket/shiprocket.repository", () => ({
  shiprocketRepository: {
    findAllShipments: vi.fn(),
    findOrderForShipment: vi.fn(),
    findShipmentById: vi.fn(),
    findCustomerOrderShipments: vi.fn(),
    createShipment: vi.fn(),
    updateShipment: vi.fn(),
    replaceTrackingEvents: vi.fn(),
  },
}));

const app = createApp();

function orderManagerToken() {
  return jwt.sign(
    {
      sub: "admin-om",
      email: "om@example.com",
      roles: ["ORDER_MANAGER"],
      permissions: ["orders:read", "orders:write"],
    },
    env.jwtAccessSecret,
    { expiresIn: "15m" }
  );
}

function customerToken(userId: string) {
  return jwt.sign(
    {
      sub: userId,
      email: `${userId}@example.com`,
      roles: ["CUSTOMER"],
      permissions: [],
    },
    env.jwtAccessSecret,
    { expiresIn: "15m" }
  );
}

describe("Shiprocket Integration", () => {
  const orderId = "11111111-1111-4111-8111-111111111111";
  const shipmentId = "22222222-2222-4222-8222-222222222222";
  const userA = "33333333-3333-4333-8333-333333333333";
  const userB = "44444444-4444-4444-8444-444444444444";

  const mutableEnv = env as { shiprocketEmail: string; shiprocketPassword: string };

  beforeEach(() => {
    vi.clearAllMocks();
    clearShiprocketTokenCache();
    mutableEnv.shiprocketEmail = "merchant@example.com";
    mutableEnv.shiprocketPassword = "secret-password";
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("refuses to fake tracking numbers when Shiprocket credentials are missing", async () => {
    mutableEnv.shiprocketEmail = "";
    mutableEnv.shiprocketPassword = "";

    vi.mocked(shiprocketRepository.findOrderForShipment).mockResolvedValueOnce({
      id: orderId,
      orderNumber: "ORD-500",
      status: OrderStatus.CONFIRMED,
      placedAt: new Date(),
      shippingAddressSnapshot: { fullName: "Ravi", city: "Bengaluru", state: "KA", pinCode: "560038" },
      items: [{ productName: "Cable", sku: "CBL-1", quantity: 1, unitPrice: "499" }],
      shipments: [],
      payments: [],
    } as never);

    const res = await request(app)
      .post("/api/v1/admin/shipments")
      .set("Authorization", `Bearer ${orderManagerToken()}`)
      .send({ orderId });

    expect(res.status).toBe(503);
    expect(res.body.errors[0].code).toBe("SHIPROCKET_UNCONFIGURED");
  });

  it("prevents duplicate shipment creation for the same order", async () => {
    vi.mocked(shiprocketRepository.findOrderForShipment).mockResolvedValueOnce({
      id: orderId,
      orderNumber: "ORD-500",
      status: OrderStatus.CONFIRMED,
      shipments: [
        { id: shipmentId, shiprocketShipmentId: "998877", status: ShipmentStatus.LABEL_CREATED },
      ],
    } as never);

    const res = await request(app)
      .post("/api/v1/admin/shipments")
      .set("Authorization", `Bearer ${orderManagerToken()}`)
      .send({ orderId });

    expect(res.status).toBe(409);
    expect(res.body.errors[0].code).toBe("SHIPMENT_ALREADY_EXISTS");
  });

  it("authenticates, refreshes on 401, creates shipment, assigns AWB, generates label, and syncs tracking", async () => {
    const fetchMock = vi
      .fn()
      // 1. /auth/login
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ token: "sr-token-1" }), { status: 200 })
      )
      // 2. /orders/create/adhoc -> 401 expired token
      .mockResolvedValueOnce(new Response(JSON.stringify({ message: "Expired" }), { status: 401 }))
      // 3. /auth/login retry
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ token: "sr-token-2" }), { status: 200 })
      )
      // 4. /orders/create/adhoc retry -> 200
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({ order_id: 7771, shipment_id: 8881, status: "NEW" }),
          { status: 200 }
        )
      )
      // 5. /courier/assign/awb
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            awb_assign_status: 1,
            response: {
              data: {
                awb_code: "AWB123456789",
                courier_company_id: 24,
                courier_name: "Delhivery Surface",
              },
            },
          }),
          { status: 200 }
        )
      )
      // 6. /courier/generate/label
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            label_created: 1,
            label_url: "https://shiprocket.in/labels/8881.pdf",
          }),
          { status: 200 }
        )
      )
      // 7. /courier/track/awb/AWB123456789
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            tracking_data: {
              track_url: "https://shiprocket.co/tracking/AWB123456789",
              shipment_track: [{ current_status: "Delivered" }],
              shipment_track_activities: [
                {
                  date: "2026-12-08 14:00:00",
                  status: "Delivered",
                  activity: "Delivered to consignee",
                  location: "Bengaluru",
                },
              ],
            },
          }),
          { status: 200 }
        )
      );

    vi.stubGlobal("fetch", fetchMock);

    // Step 1: Create shipment
    vi.mocked(shiprocketRepository.findOrderForShipment).mockResolvedValueOnce({
      id: orderId,
      orderNumber: "ORD-500",
      status: OrderStatus.CONFIRMED,
      grandTotal: "999.00",
      placedAt: new Date(),
      shippingAddressSnapshot: {
        fullName: "Ravi",
        mobile: "9876543210",
        email: "ravi@example.com",
        houseNumber: "42",
        street: "MG Road",
        area: "Indiranagar",
        city: "Bengaluru",
        state: "Karnataka",
        pinCode: "560038",
      },
      items: [{ productName: "Cable", sku: "CBL-1", quantity: 1, unitPrice: "999" }],
      shipments: [],
      payments: [{ provider: "RAZORPAY" }],
    } as never);
    vi.mocked(shiprocketRepository.createShipment).mockResolvedValueOnce({
      id: shipmentId,
      shiprocketOrderId: "7771",
      shiprocketShipmentId: "8881",
      status: ShipmentStatus.PENDING,
    } as never);

    const createRes = await request(app)
      .post("/api/v1/admin/shipments")
      .set("Authorization", `Bearer ${orderManagerToken()}`)
      .send({ orderId });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.shiprocketShipmentId).toBe("8881");

    // Step 2: Assign AWB
    vi.mocked(shiprocketRepository.findShipmentById).mockResolvedValueOnce({
      id: shipmentId,
      shiprocketShipmentId: "8881",
      carrier: "Shiprocket",
    } as never);
    vi.mocked(shiprocketRepository.updateShipment).mockResolvedValueOnce({
      id: shipmentId,
      awbCode: "AWB123456789",
      carrier: "Delhivery Surface",
      status: ShipmentStatus.LABEL_CREATED,
    } as never);

    const awbRes = await request(app)
      .post(`/api/v1/admin/shipments/${shipmentId}/assign-awb`)
      .set("Authorization", `Bearer ${orderManagerToken()}`)
      .send({});

    expect(awbRes.status).toBe(200);
    expect(awbRes.body.data.awbCode).toBe("AWB123456789");

    // Step 3: Generate Label
    vi.mocked(shiprocketRepository.findShipmentById).mockResolvedValueOnce({
      id: shipmentId,
      shiprocketShipmentId: "8881",
    } as never);
    vi.mocked(shiprocketRepository.updateShipment).mockResolvedValueOnce({
      id: shipmentId,
      labelUrl: "https://shiprocket.in/labels/8881.pdf",
    } as never);

    const labelRes = await request(app)
      .post(`/api/v1/admin/shipments/${shipmentId}/label`)
      .set("Authorization", `Bearer ${orderManagerToken()}`);

    expect(labelRes.status).toBe(200);
    expect(labelRes.body.data.labelUrl).toContain("8881.pdf");

    // Step 4: Sync Tracking
    vi.mocked(shiprocketRepository.findShipmentById).mockResolvedValueOnce({
      id: shipmentId,
      awbCode: "AWB123456789",
      trackingUrl: null,
    } as never);
    vi.mocked(shiprocketRepository.replaceTrackingEvents).mockResolvedValueOnce({
      id: shipmentId,
      status: ShipmentStatus.DELIVERED,
      trackingEvents: [{ description: "Delivered to consignee" }],
    } as never);

    const trackRes = await request(app)
      .post(`/api/v1/admin/shipments/${shipmentId}/sync-tracking`)
      .set("Authorization", `Bearer ${orderManagerToken()}`);

    expect(trackRes.status).toBe(200);
    expect(trackRes.body.data.trackingEvents).toHaveLength(1);
  });

  it("enforces customer ownership on order tracking", async () => {
    vi.mocked(shiprocketRepository.findCustomerOrderShipments).mockResolvedValue({
      id: orderId,
      orderNumber: "ORD-500",
      userId: userA,
      status: OrderStatus.SHIPPED,
      shipments: [
        {
          id: shipmentId,
          carrier: "Delhivery Surface",
          trackingNumber: "AWB123456789",
          awbCode: "AWB123456789",
          trackingUrl: "https://shiprocket.co/tracking/AWB123456789",
          status: ShipmentStatus.IN_TRANSIT,
          shippedAt: new Date(),
          deliveredAt: null,
          trackingEvents: [],
        },
      ],
    } as never);

    const forbidden = await request(app)
      .get(`/api/v1/customer/orders/${orderId}/tracking`)
      .set("Authorization", `Bearer ${customerToken(userB)}`);
    expect(forbidden.status).toBe(403);

    const allowed = await request(app)
      .get(`/api/v1/customer/orders/${orderId}/tracking`)
      .set("Authorization", `Bearer ${customerToken(userA)}`);
    expect(allowed.status).toBe(200);
    expect(allowed.body.data.shipments[0].trackingNumber).toBe("AWB123456789");
  });
});
