import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import { categoryRepository } from "../src/modules/categories/categories.repository";
import { appCache } from "../src/utils/cache";
import { buildWhereFilters } from "../src/utils/filter";
import {
  buildPaginationMeta,
  parsePagination,
} from "../src/utils/pagination";
import { buildSearchFilter } from "../src/utils/search";

vi.mock("../src/utils/transaction", () => ({
  withTransaction: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn({})),
}));

vi.mock("../src/modules/categories/categories.repository", () => ({
  categoryRepository: {
    findMany: vi.fn(),
    count: vi.fn(),
    findAllOrdered: vi.fn(),
    findById: vi.fn(),
    findBySlug: vi.fn(),
    findParentLink: vi.fn(),
    findChildren: vi.fn(),
    countChildren: vi.fn(),
    countProducts: vi.fn(),
    findProductsByCategoryIds: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

const app = createApp();

function signToken(payload: {
  sub: string;
  email: string;
  roles: string[];
  permissions: string[];
}) {
  return jwt.sign(payload, env.jwtAccessSecret, { expiresIn: "15m" });
}

describe("Backend Infrastructure", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    appCache.clear();
  });

  it("returns health status with X-Request-Id header", async () => {
    const res = await request(app)
      .get("/api/v1/health")
      .set("X-Request-Id", "test-req-123");

    expect(res.status).toBe(200);
    expect(res.headers["x-request-id"]).toBe("test-req-123");
    expect(res.body).toMatchObject({
      success: true,
      message: "Service is healthy",
      data: {
        status: "ok",
        service: "electrical-ecommerce-backend",
      },
    });
  });

  it("returns standardized 404 error envelope for unknown routes", async () => {
    const res = await request(app).get("/api/v1/does-not-exist");

    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toContain("Route not found");
    expect(Array.isArray(res.body.errors)).toBe(true);
  });

  it("serves OpenAPI spec at /api/docs.json", async () => {
    const res = await request(app).get("/api/docs.json");
    expect(res.status).toBe(200);
    expect(res.body.openapi).toBe("3.0.3");
    expect(res.body.paths["/categories"]).toBeDefined();
  });

  it("validates UUID params with Zod middleware", async () => {
    const adminToken = signToken({
      sub: "user-0",
      email: "super@example.com",
      roles: ["SUPER_ADMIN"],
      permissions: [],
    });

    const res = await request(app)
      .get("/api/v1/admin/categories/not-a-uuid")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBe("Validation failed");
    expect(res.body.errors[0].field).toBe("params.id");
  });

  it("enforces authentication, role authorization, and permissions on POST /admin/categories", async () => {
    // 1. Missing token -> 401
    const unauth = await request(app)
      .post("/api/v1/admin/categories")
      .send({ name: "Cables", slug: "cables" });
    expect(unauth.status).toBe(401);

    // 2. Wrong role -> 403
    const customerToken = signToken({
      sub: "user-1",
      email: "cust@example.com",
      roles: ["CUSTOMER"],
      permissions: [],
    });
    const wrongRole = await request(app)
      .post("/api/v1/admin/categories")
      .set("Authorization", `Bearer ${customerToken}`)
      .send({ name: "Cables", slug: "cables" });
    expect(wrongRole.status).toBe(403);

    // 3. CATEGORY_MANAGER role without catalog:write permission -> 403
    const limitedAdminToken = signToken({
      sub: "user-2",
      email: "admin@example.com",
      roles: ["CATEGORY_MANAGER"],
      permissions: ["catalog:read"],
    });
    const missingPerm = await request(app)
      .post("/api/v1/admin/categories")
      .set("Authorization", `Bearer ${limitedAdminToken}`)
      .send({ name: "Cables", slug: "cables" });
    expect(missingPerm.status).toBe(403);

    // 4. CATEGORY_MANAGER with catalog:write -> 201
    const validAdminToken = signToken({
      sub: "user-3",
      email: "admin2@example.com",
      roles: ["CATEGORY_MANAGER"],
      permissions: ["catalog:write"],
    });
    vi.mocked(categoryRepository.findBySlug).mockResolvedValue(null);
    vi.mocked(categoryRepository.create).mockResolvedValue({
      id: "11111111-1111-4111-8111-111111111111",
      name: "Cables",
      slug: "cables",
      description: null,
      image: null,
      parentId: null,
      isActive: true,
      sortOrder: 0,
      metaTitle: null,
      metaDescription: null,
      metaKeywords: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const created = await request(app)
      .post("/api/v1/admin/categories")
      .set("Authorization", `Bearer ${validAdminToken}`)
      .send({ name: "Cables", slug: "cables" });
    expect(created.status).toBe(201);
    expect(created.body.success).toBe(true);
    expect(created.body.data.slug).toBe("cables");
  });
});

describe("Query Utilities", () => {
  it("parses pagination and builds metadata", () => {
    const params = parsePagination({ page: "2", limit: "15" });
    expect(params).toEqual({ page: 2, limit: 15, skip: 15 });

    const meta = buildPaginationMeta(45, params.page, params.limit);
    expect(meta).toEqual({
      page: 2,
      limit: 15,
      total: 45,
      totalPages: 3,
      hasNextPage: true,
      hasPreviousPage: true,
    });
  });

  it("builds case-insensitive search and where filters", () => {
    const search = buildSearchFilter("copper", ["name", "slug"]);
    const where = buildWhereFilters(
      { isActive: true, parentId: undefined },
      search
    );
    expect(where).toEqual({
      isActive: true,
      OR: [
        { name: { contains: "copper", mode: "insensitive" } },
        { slug: { contains: "copper", mode: "insensitive" } },
      ],
    });
  });
});
