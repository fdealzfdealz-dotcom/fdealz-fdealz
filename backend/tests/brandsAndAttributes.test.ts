import { AttributeInputType } from "@prisma/client";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import { attributeRepository } from "../src/modules/attributes/attributes.repository";
import { brandRepository } from "../src/modules/brands/brands.repository";
import { categoryRepository } from "../src/modules/categories/categories.repository";

vi.mock("../src/utils/transaction", () => ({
  withTransaction: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn({})),
}));

vi.mock("../src/modules/brands/brands.repository", () => ({
  brandRepository: {
    findMany: vi.fn(),
    count: vi.fn(),
    findById: vi.fn(),
    findBySlug: vi.fn(),
    findByName: vi.fn(),
    countProducts: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("../src/modules/attributes/attributes.repository", () => ({
  attributeRepository: {
    findMany: vi.fn(),
    count: vi.fn(),
    findById: vi.fn(),
    findByCode: vi.fn(),
    findByCategoryIds: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("../src/modules/categories/categories.repository", () => ({
  categoryRepository: {
    findBySlug: vi.fn(),
  },
}));

const app = createApp();

function productManagerToken() {
  return jwt.sign(
    {
      sub: "admin-pm",
      email: "pm@example.com",
      roles: ["PRODUCT_MANAGER"],
      permissions: ["catalog:read", "catalog:write"],
    },
    env.jwtAccessSecret,
    { expiresIn: "15m" }
  );
}

describe("Brands & Dynamic Product Attributes", () => {
  const cablesCatId = "11111111-1111-4111-8111-111111111111";
  const speakersCatId = "22222222-2222-4222-8222-222222222222";
  const brandId = "33333333-3333-4333-8333-333333333333";

  const cableLengthAttrId = "44444444-4444-4444-8444-444444444441";
  const connectorTypeAttrId = "44444444-4444-4444-8444-444444444442";
  const outputPowerAttrId = "55555555-5555-4555-8555-555555555551";
  const connectivityAttrId = "55555555-5555-4555-8555-555555555552";

  const cableAttributes = [
    {
      id: cableLengthAttrId,
      name: "Cable Length",
      code: "cable_length",
      inputType: AttributeInputType.MEASUREMENT,
      unit: "m",
      isRequired: true,
      isFilterable: true,
      isComparable: true,
      sortOrder: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      categories: [
        {
          id: "cac-1",
          attributeId: cableLengthAttrId,
          categoryId: cablesCatId,
          createdAt: new Date(),
          category: { id: cablesCatId, name: "Cables", slug: "cables" },
        },
      ],
      options: [],
    },
    {
      id: connectorTypeAttrId,
      name: "Connector Type",
      code: "connector_type",
      inputType: AttributeInputType.SELECT,
      unit: null,
      isRequired: true,
      isFilterable: true,
      isComparable: true,
      sortOrder: 2,
      createdAt: new Date(),
      updatedAt: new Date(),
      categories: [
        {
          id: "cac-2",
          attributeId: connectorTypeAttrId,
          categoryId: cablesCatId,
          createdAt: new Date(),
          category: { id: cablesCatId, name: "Cables", slug: "cables" },
        },
      ],
      options: [
        {
          id: "opt-1",
          attributeId: connectorTypeAttrId,
          label: "3.5mm AUX",
          value: "3_5mm_aux",
          sortOrder: 1,
          createdAt: new Date(),
        },
        {
          id: "opt-2",
          attributeId: connectorTypeAttrId,
          label: "XLR",
          value: "xlr",
          sortOrder: 2,
          createdAt: new Date(),
        },
      ],
    },
  ];

  const speakerAttributes = [
    {
      id: outputPowerAttrId,
      name: "Output Power",
      code: "output_power",
      inputType: AttributeInputType.MEASUREMENT,
      unit: "W",
      isRequired: true,
      isFilterable: true,
      isComparable: true,
      sortOrder: 1,
      createdAt: new Date(),
      updatedAt: new Date(),
      categories: [
        {
          id: "cac-3",
          attributeId: outputPowerAttrId,
          categoryId: speakersCatId,
          createdAt: new Date(),
          category: { id: speakersCatId, name: "Speakers", slug: "speakers" },
        },
      ],
      options: [],
    },
    {
      id: connectivityAttrId,
      name: "Connectivity",
      code: "connectivity",
      inputType: AttributeInputType.MULTI_SELECT,
      unit: null,
      isRequired: true,
      isFilterable: true,
      isComparable: true,
      sortOrder: 2,
      createdAt: new Date(),
      updatedAt: new Date(),
      categories: [
        {
          id: "cac-4",
          attributeId: connectivityAttrId,
          categoryId: speakersCatId,
          createdAt: new Date(),
          category: { id: speakersCatId, name: "Speakers", slug: "speakers" },
        },
      ],
      options: [
        {
          id: "opt-3",
          attributeId: connectivityAttrId,
          label: "Bluetooth",
          value: "bluetooth",
          sortOrder: 1,
          createdAt: new Date(),
        },
        {
          id: "opt-4",
          attributeId: connectivityAttrId,
          label: "Optical",
          value: "optical",
          sortOrder: 2,
          createdAt: new Date(),
        },
      ],
    },
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a brand with SEO metadata and prevents unsafe delete when products exist", async () => {
    vi.mocked(brandRepository.findBySlug).mockResolvedValueOnce(null);
    vi.mocked(brandRepository.findByName).mockResolvedValueOnce(null);
    vi.mocked(brandRepository.create).mockResolvedValueOnce({
      id: brandId,
      name: "Havells",
      slug: "havells",
      logoUrl: "https://example.com/havells.png",
      description: "Electrical equipment",
      websiteUrl: null,
      isActive: true,
      metaTitle: "Havells Electricals",
      metaDescription: "Shop Havells cables and switchgear",
      metaKeywords: "havells, cables",
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    const createRes = await request(app)
      .post("/api/v1/admin/brands")
      .set("Authorization", `Bearer ${productManagerToken()}`)
      .send({
        name: "Havells",
        slug: "havells",
        logoUrl: "https://example.com/havells.png",
        metaTitle: "Havells Electricals",
        metaDescription: "Shop Havells cables and switchgear",
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.metaTitle).toBe("Havells Electricals");

    // Safe delete blocked when products reference the brand
    vi.mocked(brandRepository.findById).mockResolvedValueOnce({
      id: brandId,
      name: "Havells",
      slug: "havells",
      logoUrl: null,
      description: null,
      websiteUrl: null,
      isActive: true,
      metaTitle: null,
      metaDescription: null,
      metaKeywords: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(brandRepository.countProducts).mockResolvedValueOnce(4);

    const deleteRes = await request(app)
      .delete(`/api/v1/admin/brands/${brandId}`)
      .set("Authorization", `Bearer ${productManagerToken()}`);

    expect(deleteRes.status).toBe(400);
    expect(deleteRes.body.errors[0].code).toBe("HAS_PRODUCTS");
  });

  it("returns distinct specification attributes for Cables vs Speakers", async () => {
    vi.mocked(attributeRepository.findByCategoryIds).mockResolvedValueOnce(
      cableAttributes
    );

    const cableRes = await request(app)
      .post("/api/v1/admin/attributes/by-categories")
      .set("Authorization", `Bearer ${productManagerToken()}`)
      .send({ categoryIds: [cablesCatId] });

    expect(cableRes.status).toBe(200);
    expect(cableRes.body.data.map((a: { code: string }) => a.code)).toEqual([
      "cable_length",
      "connector_type",
    ]);

    vi.mocked(attributeRepository.findByCategoryIds).mockResolvedValueOnce(
      speakerAttributes
    );

    const speakerRes = await request(app)
      .post("/api/v1/admin/attributes/by-categories")
      .set("Authorization", `Bearer ${productManagerToken()}`)
      .send({ categoryIds: [speakersCatId] });

    expect(speakerRes.status).toBe(200);
    expect(speakerRes.body.data.map((a: { code: string }) => a.code)).toEqual([
      "output_power",
      "connectivity",
    ]);
  });

  it("prevents incompatible attribute values and accepts valid category-specific values", async () => {
    // 1. Incompatible values for Cables: text in MEASUREMENT + invalid SELECT option
    vi.mocked(attributeRepository.findByCategoryIds).mockResolvedValueOnce(
      cableAttributes
    );

    const invalidCableRes = await request(app)
      .post("/api/v1/admin/attributes/validate-values")
      .set("Authorization", `Bearer ${productManagerToken()}`)
      .send({
        categoryIds: [cablesCatId],
        values: [
          { attributeId: cableLengthAttrId, value: "two-meters" },
          { attributeId: connectorTypeAttrId, value: "hdmi" },
        ],
      });

    expect(invalidCableRes.status).toBe(400);
    expect(invalidCableRes.body.errors).toHaveLength(2);

    // 2. Valid values for Speakers: numeric MEASUREMENT + valid MULTI_SELECT array
    vi.mocked(attributeRepository.findByCategoryIds).mockResolvedValueOnce(
      speakerAttributes
    );

    const validSpeakerRes = await request(app)
      .post("/api/v1/admin/attributes/validate-values")
      .set("Authorization", `Bearer ${productManagerToken()}`)
      .send({
        categoryIds: [speakersCatId],
        values: [
          { attributeId: outputPowerAttrId, value: 120 },
          { attributeId: connectivityAttrId, value: ["bluetooth", "optical"] },
        ],
      });

    expect(validSpeakerRes.status).toBe(200);
    expect(validSpeakerRes.body.data.valid).toBe(true);
  });

  it("serves configured filterable attributes for customer category filtering", async () => {
    vi.mocked(categoryRepository.findBySlug).mockResolvedValueOnce({
      id: speakersCatId,
      name: "Speakers",
      slug: "speakers",
      description: null,
      image: null,
      parentId: null,
      isActive: true,
      sortOrder: 1,
      metaTitle: null,
      metaDescription: null,
      metaKeywords: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    });
    vi.mocked(attributeRepository.findByCategoryIds).mockResolvedValueOnce(
      speakerAttributes
    );

    const res = await request(app).get("/api/v1/categories/speakers/filters");

    expect(res.status).toBe(200);
    expect(res.body.data.category.slug).toBe("speakers");
    expect(res.body.data.filters).toHaveLength(2);
  });
});
