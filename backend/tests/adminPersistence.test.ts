import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => {
  const model = () => ({
    count: vi.fn(),
    findMany: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
    createMany: vi.fn(),
    update: vi.fn(),
    upsert: vi.fn(),
    delete: vi.fn(),
    deleteMany: vi.fn(),
  });
  return {
    category: model(),
    product: model(),
    productCategory: model(),
    productVariant: model(),
    productSpecification: model(),
    storeSetting: model(),
    brand: model(),
    banner: model(),
    coupon: model(),
    mediaAsset: model(),
  };
});
vi.mock("../src/config/prisma", () => ({ prisma: db }));

import { createApp } from "../src/app";
import { bootstrapInitialCatalog } from "../src/config/bootstrapAdmin";
import { env } from "../src/config/env";
import { appCache } from "../src/utils/cache";

const app = createApp();
const ID = "11111111-1111-4111-8111-111111111111";
const token = jwt.sign(
  {
    sub: "admin-1",
    email: "admin@example.com",
    roles: ["SUPER_ADMIN"],
    permissions: ["catalog:read", "catalog:write", "marketing:write"],
  },
  env.jwtAccessSecret,
  { expiresIn: "15m" }
);

beforeEach(() => {
  vi.resetAllMocks();
  appCache.clear();
});

describe("starter catalog on server start", () => {
  it("writes nothing once the starter catalog exists", async () => {
    db.storeSetting.findUnique.mockResolvedValue({ value: true });
    await bootstrapInitialCatalog();

    for (const model of [db.category, db.product, db.productVariant]) {
      for (const write of [
        "create",
        "createMany",
        "update",
        "upsert",
        "delete",
        "deleteMany",
      ] as const) {
        expect(model[write]).not.toHaveBeenCalled();
      }
    }
  });

  it("only adds missing categories to a store that already has a catalog", async () => {
    db.storeSetting.findUnique.mockResolvedValue(null);
    db.category.count.mockResolvedValue(2);
    db.product.count.mockResolvedValue(1);
    db.category.findMany.mockResolvedValue([{ name: "extension boards" }]);
    db.category.createMany.mockResolvedValue({ count: 5 });
    await bootstrapInitialCatalog();

    const added = db.category.createMany.mock.calls[0][0].data;
    expect(added).toHaveLength(5);
    expect(added.map((c: { name: string }) => c.name)).not.toContain(
      "Extension Boards"
    );
    expect(db.product.create).not.toHaveBeenCalled();
    expect(db.product.update).not.toHaveBeenCalled();
    expect(db.category.deleteMany).not.toHaveBeenCalled();
    expect(db.storeSetting.create).toHaveBeenCalledOnce();
  });
});

describe("admin writes", () => {
  it("deletes a product", async () => {
    db.product.findUnique.mockResolvedValue({ id: ID });
    db.product.delete.mockResolvedValue({ id: ID });
    const res = await request(app)
      .delete(`/api/v1/admin/products/${ID}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(db.product.delete).toHaveBeenCalledWith({ where: { id: ID } });
  });

  it("stores a date-only coupon expiry as a date", async () => {
    db.coupon.update.mockResolvedValue({ id: ID });
    const res = await request(app)
      .patch(`/api/v1/admin/coupons/${ID}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ expiresAt: "2027-06-01", minOrderAmount: "" });
    expect(res.status).toBe(200);
    expect(db.coupon.update.mock.calls[0][0].data).toEqual({
      expiresAt: new Date("2027-06-01"),
      minOrderAmount: null,
    });
  });

  it("rejects a banner with an unsafe link", async () => {
    const res = await request(app)
      .post("/api/v1/admin/banners")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Sale",
        imageUrl: "/a.jpg",
        linkUrl: "javascript:alert(1)",
      });
    expect(res.status).toBe(400);
    expect(db.banner.create).not.toHaveBeenCalled();
  });
});

describe("storefront reads", () => {
  it("hides the children of a disabled category and is never cached", async () => {
    db.category.findMany.mockResolvedValue([
      { id: "a", name: "A", slug: "a", parentId: null },
      { id: "b", name: "B", slug: "b", parentId: "disabled-parent" },
    ]);
    // No products, so every category in the tree counts 0
    db.productCategory.findMany.mockResolvedValue([]);
    const res = await request(app).get("/api/v1/categories/tree");
    expect(res.body.data.map((c: { id: string }) => c.id)).toEqual(["a"]);
    expect(res.headers["cache-control"]).toBe("no-store");
  });

  it("serves an uploaded image from the database", async () => {
    db.mediaAsset.findUnique.mockResolvedValue({
      mimeType: "image/png", size: null,
      data: new Uint8Array([1, 2, 3]),
    });
    const res = await request(app).get(`/api/v1/media/${ID}`);
    expect(res.status).toBe(200);
    expect(res.headers["content-type"]).toBe("image/png");
    expect(res.headers["cache-control"]).toContain("immutable");
  });
});
