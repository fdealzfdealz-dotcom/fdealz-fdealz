import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  user: { findUnique: vi.fn(), update: vi.fn(), delete: vi.fn() },
  role: { findUnique: vi.fn() },
  userRole: { deleteMany: vi.fn(), create: vi.fn() },
  refreshToken: { updateMany: vi.fn() },
  contactMessage: { create: vi.fn() },
}));
vi.mock("../src/config/prisma", () => ({ prisma: db }));
vi.mock("../src/utils/transaction", () => ({
  withTransaction: (fn: (tx: unknown) => Promise<unknown>) => fn(db),
}));

import { createApp } from "../src/app";
import { env } from "../src/config/env";
import { isAccessRevoked } from "../src/utils/accessRevocation";

const app = createApp();
const ADMIN_ID = "11111111-1111-4111-8111-111111111111";
const OTHER_ID = "22222222-2222-4222-8222-222222222222";
const STAFF_ID = "33333333-3333-4333-8333-333333333333";

const bearer = (sub: string, role: string, permissions: string[] = []) =>
  `Bearer ${jwt.sign(
    { sub, email: `${sub}@example.com`, roles: [role], permissions },
    env.jwtAccessSecret,
    { expiresIn: "15m" }
  )}`;
const superAdmin = bearer(ADMIN_ID, "SUPER_ADMIN");

function storedUser(roles: string[], orders = 0) {
  db.user.findUnique.mockResolvedValue({
    email: "someone@example.com",
    isActive: true,
    roles: roles.map((name) => ({ role: { name } })),
    _count: { orders, returnRequests: 0 },
  });
}

beforeEach(() => {
  vi.resetAllMocks();
});

describe("customer accounts", () => {
  const url = `/api/v1/admin/customers/${OTHER_ID}`;

  it("keeps a customer who has orders", async () => {
    storedUser(["CUSTOMER"], 3);
    const res = await request(app).delete(url).set("Authorization", superAdmin);
    expect(res.status).toBe(409);
    expect(db.user.delete).not.toHaveBeenCalled();
  });

  it("does not delete staff through the customer list", async () => {
    storedUser(["CUSTOMER", "ORDER_MANAGER"]);
    const res = await request(app).delete(url).set("Authorization", superAdmin);
    expect(res.status).toBe(400);
    expect(db.user.delete).not.toHaveBeenCalled();
  });
});

describe("staff accounts", () => {
  it("does not let admins delete themselves", async () => {
    storedUser(["SUPER_ADMIN"]);
    const res = await request(app)
      .delete(`/api/v1/admin/staff/${ADMIN_ID}`)
      .set("Authorization", superAdmin);
    expect(res.status).toBe(400);
    expect(db.user.delete).not.toHaveBeenCalled();
  });

  it("blocks a deactivated staff member at once", async () => {
    const staffToken = bearer(STAFF_ID, "ORDER_MANAGER", ["orders:read"]);
    storedUser(["ORDER_MANAGER"]);
    db.user.update.mockResolvedValue({ id: STAFF_ID });

    const res = await request(app)
      .patch(`/api/v1/admin/staff/${STAFF_ID}`)
      .set("Authorization", superAdmin)
      .send({ isActive: false });
    expect(res.status).toBe(200);
    expect(db.refreshToken.updateMany).toHaveBeenCalledOnce();

    const blocked = await request(app)
      .get("/api/v1/admin/orders")
      .set("Authorization", staffToken);
    expect(blocked.status).toBe(401);
    // Tokens from a later sign-in work again
    expect(isAccessRevoked(STAFF_ID, Math.floor(Date.now() / 1000) + 5)).toBe(
      false
    );
  });
});

describe("contact form", () => {
  it("stores the message", async () => {
    db.contactMessage.create.mockResolvedValue({ id: OTHER_ID });
    const res = await request(app).post("/api/v1/contact").send({
      name: "Sita",
      email: "Sita@Example.com",
      phone: "9876543210",
      subject: "General Inquiry",
      message: "Do you have 6 mm cable?",
    });
    expect(res.status).toBe(201);
    expect(db.contactMessage.create).toHaveBeenCalledWith({
      data: expect.objectContaining({ email: "sita@example.com" }),
    });
  });

  it("is only readable by staff", async () => {
    const res = await request(app)
      .get("/api/v1/admin/messages")
      .set("Authorization", bearer(OTHER_ID, "CUSTOMER"));
    expect(res.status).toBe(403);
  });
});
