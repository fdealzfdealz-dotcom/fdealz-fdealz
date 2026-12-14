import { ProductStatus } from "@prisma/client";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import { productRepository } from "../src/modules/products/products.repository";

vi.mock("../src/utils/transaction", () => ({
  withTransaction: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn({})),
}));

vi.mock("../src/utils/sequence", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../src/utils/sequence")>()),
  nextSequenceNumber: vi.fn().mockResolvedValue("FDZ-013"),
}));

vi.mock("../src/modules/attributes/attributes.service", () => ({
  attributeService: {
    validateValuesForCategories: vi.fn().mockResolvedValue({ valid: true }),
  },
}));

vi.mock("../src/modules/categories/categories.repository", () => ({
  categoryRepository: {
    findBySlug: vi.fn().mockResolvedValue({
      id: "11111111-1111-4111-8111-111111111111",
      name: "Cables",
      slug: "cables",
      parentId: null,
      isActive: true,
    }),
    findAllOrdered: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock("../src/modules/products/products.repository", () => ({
  productRepository: {
    findMany: vi.fn(),
    count: vi.fn(),
    findById: vi.fn(),
    findBySlug: vi.fn(),
    findBySku: vi.fn(),
    findRelated: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    findImageById: vi.fn(),
    updateImageOrder: vi.fn(),
    deleteImage: vi.fn(),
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

const cat1 = "11111111-1111-4111-8111-111111111111";
const cat2 = "22222222-2222-4222-8222-222222222222";
const brandId = "33333333-3333-4333-8333-333333333333";
const productId = "44444444-4444-4444-8444-444444444444";
const imageId1 = "55555555-5555-4555-8555-555555555551";
const imageId2 = "55555555-5555-4555-8555-555555555552";

function makeMockProduct(status: ProductStatus = ProductStatus.ACTIVE) {
  const now = new Date();
  return {
    id: productId,
    name: "Havells 2.5mm Copper Cable",
    slug: "havells-2-5mm-copper-cable",
    sku: "HAV-CBL-25",
    modelNumber: "HV-2026",
    partNumber: "PN-9981",
    shortDescription: "Flame retardant copper wire",
    description: "90m coil flame retardant insulated copper cable",
    highlights: ["99.9% Pure Copper", "ISI Certified"],
    brandId,
    basePrice: "1499.00",
    compareAtPrice: "1899.00",
    discountPercent: "21.00",
    costPrice: "1100.00",
    taxRate: "18.00",
    hsnCode: "8544",
    status,
    isFeatured: true,
    weightKg: "2.400",
    dimensions: { lengthCm: 30, widthCm: 30, heightCm: 10 },
    shippingInfo: "Ships within 24 hours",
    metaTitle: "Havells 2.5mm Copper Cable",
    metaDescription: "Buy Havells 2.5mm FR copper cable",
    metaKeywords: "havells, cable",
    createdAt: now,
    updatedAt: now,
    brand: { id: brandId, name: "Havells", slug: "havells" },
    categories: [
      {
        categoryId: cat1,
        isPrimary: true,
        category: { id: cat1, name: "Cables", slug: "cables" },
      },
      {
        categoryId: cat2,
        isPrimary: false,
        category: { id: cat2, name: "Wires", slug: "wires" },
      },
    ],
    images: [
      { id: imageId1, url: "https://example.com/1.jpg", altText: "Front", isPrimary: true, sortOrder: 0 },
      { id: imageId2, url: "https://example.com/2.jpg", altText: "Side", isPrimary: false, sortOrder: 1 },
    ],
    variants: [
      {
        id: "var-1",
        sku: "HAV-CBL-25-RED",
        name: "90m / Red",
        price: "1499.00",
        isDefault: true,
        isActive: true,
        options: { color: "Red", length: "90m" },
        inventory: { quantityOnHand: 40, quantityReserved: 0 },
      },
    ],
    attributeValues: [],
    specifications: [],
    warranty: { durationMonths: 24, warrantyType: "Manufacturer", coverageDetails: "2 years" },
    documents: [],
  };
}

describe("Product Management & Customer APIs", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates a product with multiple categories, variants, and stock", async () => {
    vi.mocked(productRepository.findBySlug).mockResolvedValueOnce(null);
    vi.mocked(productRepository.findBySku).mockResolvedValueOnce(null);
    vi.mocked(productRepository.create).mockResolvedValueOnce(
      makeMockProduct(ProductStatus.DRAFT) as never
    );

    const res = await request(app)
      .post("/api/v1/admin/products")
      .set("Authorization", `Bearer ${productManagerToken()}`)
      .send({
        name: "Havells 2.5mm Copper Cable",
        slug: "havells-2-5mm-copper-cable",
        sku: "HAV-CBL-25",
        modelNumber: "HV-2026",
        partNumber: "PN-9981",
        brandId,
        categoryIds: [cat1, cat2],
        basePrice: 1499,
        compareAtPrice: 1899,
        discountPercent: 21,
        taxRate: 18,
        hsnCode: "8544",
        variants: [
          {
            sku: "HAV-CBL-25-RED",
            name: "90m / Red",
            price: 1499,
            initialStock: 40,
            options: { color: "Red", length: "90m" },
          },
        ],
        warranty: { durationMonths: 24, warrantyType: "Manufacturer" },
      });

    expect(res.status).toBe(201);
    expect(res.body.data.categories).toHaveLength(2);
    expect(res.body.data.variants[0].inventory.quantityOnHand).toBe(40);
  });

  it("publishes, archives, reorders images, and deletes an image", async () => {
    vi.mocked(productRepository.findById).mockResolvedValue(
      makeMockProduct(ProductStatus.ACTIVE) as never
    );
    vi.mocked(productRepository.update).mockResolvedValue(
      makeMockProduct(ProductStatus.ARCHIVED) as never
    );

    const statusRes = await request(app)
      .patch(`/api/v1/admin/products/${productId}/status`)
      .set("Authorization", `Bearer ${productManagerToken()}`)
      .send({ status: "ARCHIVED" });

    expect(statusRes.status).toBe(200);
    expect(statusRes.body.data.status).toBe("ARCHIVED");

    const reorderRes = await request(app)
      .patch(`/api/v1/admin/products/${productId}/images/reorder`)
      .set("Authorization", `Bearer ${productManagerToken()}`)
      .send({ orderedImageIds: [imageId2, imageId1] });
    expect(reorderRes.status).toBe(200);
    expect(productRepository.updateImageOrder).toHaveBeenCalledTimes(2);

    vi.mocked(productRepository.findImageById).mockResolvedValueOnce({
      id: imageId2,
      productId,
      variantId: null,
      url: "https://example.com/2.jpg",
      altText: null,
      isPrimary: false,
      sortOrder: 1,
      createdAt: new Date(),
    });
    vi.mocked(productRepository.deleteImage).mockResolvedValueOnce({
      id: imageId2,
    } as never);

    const delImgRes = await request(app)
      .delete(`/api/v1/admin/products/${productId}/images/${imageId2}`)
      .set("Authorization", `Bearer ${productManagerToken()}`);
    expect(delImgRes.status).toBe(200);
  });

  it("supports bulk import and bulk export", async () => {
    vi.mocked(productRepository.findBySlug).mockResolvedValueOnce(null);
    vi.mocked(productRepository.findBySku).mockResolvedValueOnce(null);
    vi.mocked(productRepository.create).mockResolvedValueOnce(
      makeMockProduct() as never
    );

    const importRes = await request(app)
      .post("/api/v1/admin/products/bulk-import")
      .set("Authorization", `Bearer ${productManagerToken()}`)
      .send({
        products: [
          {
            name: "Havells 2.5mm Copper Cable",
            slug: "havells-2-5mm-copper-cable",
            sku: "HAV-CBL-25",
            categoryIds: [cat1],
            basePrice: 1499,
            variants: [{ sku: "HAV-CBL-25-RED", name: "90m", price: 1499 }],
          },
        ],
      });

    expect(importRes.status).toBe(201);
    expect(importRes.body.data.importedCount).toBe(1);

    vi.mocked(productRepository.findMany).mockResolvedValueOnce([
      makeMockProduct() as never,
    ]);
    vi.mocked(productRepository.count).mockResolvedValueOnce(1);

    const exportRes = await request(app)
      .get("/api/v1/admin/products/bulk-export")
      .set("Authorization", `Bearer ${productManagerToken()}`);

    expect(exportRes.status).toBe(200);
    expect(exportRes.body.data).toHaveLength(1);
    expect(exportRes.body.data[0].sku).toBe("HAV-CBL-25");
  });

  it("serves customer product listing, featured, detail, and related products", async () => {
    vi.mocked(productRepository.findMany).mockResolvedValue([
      makeMockProduct() as never,
    ]);
    vi.mocked(productRepository.count).mockResolvedValue(1);

    const listRes = await request(app).get(
      "/api/v1/products?categorySlug=cables&brandSlug=havells&attributeCode=wire_material&attributeValue=copper&search=cable"
    );
    expect(listRes.status).toBe(200);
    expect(listRes.body.data.items).toHaveLength(1);

    const featuredRes = await request(app).get("/api/v1/products/featured");
    expect(featuredRes.status).toBe(200);
    expect(featuredRes.body.data).toHaveLength(1);

    vi.mocked(productRepository.findBySlug).mockResolvedValue(
      makeMockProduct() as never
    );
    const detailRes = await request(app).get(
      "/api/v1/products/havells-2-5mm-copper-cable"
    );
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.hsnCode).toBe("8544");

    vi.mocked(productRepository.findRelated).mockResolvedValue([]);
    const relatedRes = await request(app).get(
      "/api/v1/products/havells-2-5mm-copper-cable/related"
    );
    expect(relatedRes.status).toBe(200);
  });

  it("gives a new product without a SKU the next FDZ number, variants -V1, -V2", async () => {
    vi.mocked(productRepository.findBySlug).mockResolvedValueOnce(null);
    vi.mocked(productRepository.findBySku).mockResolvedValueOnce(null);
    vi.mocked(productRepository.create).mockResolvedValueOnce(
      makeMockProduct(ProductStatus.DRAFT) as never
    );

    const res = await request(app)
      .post("/api/v1/admin/products")
      .set("Authorization", `Bearer ${productManagerToken()}`)
      .send({
        name: "Serial Numbered Cable",
        slug: "serial-numbered-cable",
        brandId,
        categoryIds: [cat1],
        basePrice: 499,
        variants: [
          { name: "1m", price: 499 },
          { name: "2m", price: 599 },
        ],
      });

    expect(res.status).toBe(201);
    const data = vi.mocked(productRepository.create).mock.calls[0][0] as {
      sku: string;
      variants: { create: Array<{ sku: string }> };
    };
    expect(data.sku).toBe("FDZ-013");
    expect(data.variants.create.map((v) => v.sku)).toEqual(["FDZ-013-V1", "FDZ-013-V2"]);
  });

  it("filters the listing by the home page Trending and New Arrival picks", async () => {
    vi.mocked(productRepository.findMany).mockResolvedValue([]);
    vi.mocked(productRepository.count).mockResolvedValue(0);

    const res = await request(app).get(
      "/api/v1/products?isTrending=true&isNewArrival=false"
    );
    expect(res.status).toBe(200);
    const where = vi.mocked(productRepository.findMany).mock.calls[0][0];
    expect(where).toMatchObject({
      status: ProductStatus.ACTIVE,
      isTrending: true,
      isNewArrival: false,
    });
  });
});
