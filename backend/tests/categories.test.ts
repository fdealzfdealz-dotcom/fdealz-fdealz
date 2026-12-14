import type { Category } from "@prisma/client";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import { categoryRepository } from "../src/modules/categories/categories.repository";
import { appCache } from "../src/utils/cache";

vi.mock("../src/utils/transaction", () => ({
  withTransaction: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn({})),
}));

vi.mock("../src/modules/categories/categories.repository", () => ({
  categoryRepository: {
    findMany: vi.fn(),
    count: vi.fn(),
    findAllOrdered: vi.fn(),
    findActiveProductLinks: vi.fn().mockResolvedValue([]),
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

function adminToken() {
  return jwt.sign(
    {
      sub: "admin-1",
      email: "catmgr@example.com",
      roles: ["CATEGORY_MANAGER"],
      permissions: ["catalog:read", "catalog:write"],
    },
    env.jwtAccessSecret,
    { expiresIn: "15m" }
  );
}

function makeCategory(
  id: string,
  name: string,
  slug: string,
  parentId: string | null,
  sortOrder = 0,
  isActive = true
): Category {
  const now = new Date();
  return {
    id,
    name,
    slug,
    description: null,
    image: null,
    parentId,
    isActive,
    sortOrder,
    metaTitle: null,
    metaDescription: null,
    metaKeywords: null,
    createdAt: now,
    updatedAt: now,
  };
}

describe("Dynamic Hierarchical Categories (5+ Levels & Movement)", () => {
  const ids = [
    "11111111-1111-4111-8111-111111111111", // Level 1
    "22222222-2222-4222-8222-222222222222", // Level 2
    "33333333-3333-4333-8333-333333333333", // Level 3
    "44444444-4444-4444-8444-444444444444", // Level 4
    "55555555-5555-4555-8555-555555555555", // Level 5
    "66666666-6666-4666-8666-666666666666", // Level 6
  ];

  const sixLevelCategories: Category[] = [
    makeCategory(ids[0], "Electrical", "electrical", null, 1),
    makeCategory(ids[1], "Cables", "cables", ids[0], 1),
    makeCategory(ids[2], "Audio Cables", "audio-cables", ids[1], 1),
    makeCategory(ids[3], "Balanced Cables", "balanced-cables", ids[2], 1),
    makeCategory(ids[4], "XLR Interconnects", "xlr-interconnects", ids[3], 1),
    makeCategory(ids[5], "Gold-Plated XLR", "gold-plated-xlr", ids[4], 1),
  ];

  beforeEach(() => {
    vi.clearAllMocks();
    appCache.clear();
  });

  it("builds a 6-level nested tree with fullPath and depth, and caches customer tree", async () => {
    vi.mocked(categoryRepository.findAllOrdered).mockResolvedValue(
      sixLevelCategories
    );

    const res1 = await request(app).get("/api/v1/categories/tree");
    expect(res1.status).toBe(200);
    expect(categoryRepository.findAllOrdered).toHaveBeenCalledTimes(1);

    // Traverse down 6 levels
    let cursor = res1.body.data[0];
    expect(cursor.depth).toBe(0);
    expect(cursor.fullPath).toBe("electrical");
    for (let level = 1; level < 6; level++) {
      expect(cursor.children).toHaveLength(1);
      cursor = cursor.children[0];
      expect(cursor.depth).toBe(level);
    }
    expect(cursor.slug).toBe("gold-plated-xlr");
    expect(cursor.fullPath).toBe(
      "electrical/cables/audio-cables/balanced-cables/xlr-interconnects/gold-plated-xlr"
    );

    // Second call uses cache
    const res2 = await request(app).get("/api/v1/categories/tree");
    expect(res2.status).toBe(200);
    expect(categoryRepository.findAllOrdered).toHaveBeenCalledTimes(1);
  });

  it("returns 6-level ancestor breadcrumbs on GET /api/v1/categories/:slug", async () => {
    vi.mocked(categoryRepository.findBySlug).mockResolvedValue(
      sixLevelCategories[5]
    );
    vi.mocked(categoryRepository.findAllOrdered).mockResolvedValue(
      sixLevelCategories
    );
    vi.mocked(categoryRepository.findChildren).mockResolvedValue([]);

    const res = await request(app).get(
      "/api/v1/categories/gold-plated-xlr"
    );

    expect(res.status).toBe(200);
    expect(res.body.data.breadcrumbs).toHaveLength(6);
    expect(res.body.data.breadcrumbs[5].fullPath).toBe(
      "electrical/cables/audio-cables/balanced-cables/xlr-interconnects/gold-plated-xlr"
    );
  });

  it("prevents moving a category into its own 5-level descendant (cycle detection)", async () => {
    // Attempt to move Level 1 (ids[0]) under Level 6 (ids[5])
    vi.mocked(categoryRepository.findParentLink)
      .mockResolvedValueOnce({ id: ids[0], parentId: null })
      .mockResolvedValueOnce({ id: ids[5], parentId: ids[4] })
      .mockResolvedValueOnce({ id: ids[4], parentId: ids[3] })
      .mockResolvedValueOnce({ id: ids[3], parentId: ids[2] })
      .mockResolvedValueOnce({ id: ids[2], parentId: ids[1] })
      .mockResolvedValueOnce({ id: ids[1], parentId: ids[0] });

    const res = await request(app)
      .patch(`/api/v1/admin/categories/${ids[0]}/move`)
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ parentId: ids[5] });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body.errors[0].code).toBe("CATEGORY_CYCLE");
  });

  it("moves a nested category to root and invalidates cache", async () => {
    // Prime cache
    vi.mocked(categoryRepository.findAllOrdered).mockResolvedValue(
      sixLevelCategories
    );
    await request(app).get("/api/v1/categories/tree");
    expect(categoryRepository.findAllOrdered).toHaveBeenCalledTimes(1);

    // Move Level 3 (ids[2]) to root (parentId: null)
    vi.mocked(categoryRepository.findParentLink).mockResolvedValueOnce({
      id: ids[2],
      parentId: ids[1],
    });
    vi.mocked(categoryRepository.update).mockResolvedValueOnce(
      makeCategory(ids[2], "Audio Cables", "audio-cables", null, 0)
    );

    const moveRes = await request(app)
      .patch(`/api/v1/admin/categories/${ids[2]}/move`)
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ parentId: null, sortOrder: 0 });

    expect(moveRes.status).toBe(200);
    expect(moveRes.body.data.parentId).toBeNull();

    // Cache should be invalidated, so next tree call hits repository again
    await request(app).get("/api/v1/categories/tree");
    expect(categoryRepository.findAllOrdered).toHaveBeenCalledTimes(2);
  });

  it("prevents duplicate slugs on create", async () => {
    vi.mocked(categoryRepository.findBySlug).mockResolvedValueOnce(
      sixLevelCategories[1]
    );

    const res = await request(app)
      .post("/api/v1/admin/categories")
      .set("Authorization", `Bearer ${adminToken()}`)
      .send({ name: "Cables Duplicate", slug: "cables" });

    expect(res.status).toBe(409);
    expect(res.body.errors[0].code).toBe("DUPLICATE_SLUG");
  });

  it("prevents unsafe deletion when category has children or assigned products", async () => {
    // Has children
    vi.mocked(categoryRepository.findParentLink).mockResolvedValueOnce({
      id: ids[0],
      parentId: null,
    });
    vi.mocked(categoryRepository.countChildren).mockResolvedValueOnce(1);
    vi.mocked(categoryRepository.countProducts).mockResolvedValueOnce(0);

    const childBlockRes = await request(app)
      .delete(`/api/v1/admin/categories/${ids[0]}`)
      .set("Authorization", `Bearer ${adminToken()}`);
    expect(childBlockRes.status).toBe(400);
    expect(childBlockRes.body.errors[0].code).toBe("HAS_CHILDREN");

    // Has products
    vi.mocked(categoryRepository.findParentLink).mockResolvedValueOnce({
      id: ids[5],
      parentId: ids[4],
    });
    vi.mocked(categoryRepository.countChildren).mockResolvedValueOnce(0);
    vi.mocked(categoryRepository.countProducts).mockResolvedValueOnce(3);

    const prodBlockRes = await request(app)
      .delete(`/api/v1/admin/categories/${ids[5]}`)
      .set("Authorization", `Bearer ${adminToken()}`);
    expect(prodBlockRes.status).toBe(400);
    expect(prodBlockRes.body.errors[0].code).toBe("HAS_PRODUCTS");
  });
});
