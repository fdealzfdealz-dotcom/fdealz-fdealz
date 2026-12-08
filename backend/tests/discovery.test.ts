import { ProductStatus } from "@prisma/client";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { categoryRepository } from "../src/modules/categories/categories.repository";
import { productRepository } from "../src/modules/products/products.repository";

vi.mock("../src/modules/categories/categories.repository", () => ({
  categoryRepository: {
    findBySlug: vi.fn(),
    findAllOrdered: vi.fn(),
  },
}));

vi.mock("../src/modules/products/products.repository", () => ({
  productRepository: {
    findMany: vi.fn(),
    count: vi.fn(),
    findByIds: vi.fn(),
  },
}));

const app = createApp();

describe("Search & Product Discovery", () => {
  const parentCatId = "11111111-1111-4111-8111-111111111111";
  const childCatId = "22222222-2222-4222-8222-222222222222";
  const prod1Id = "33333333-3333-4333-8333-333333333331";
  const prod2Id = "33333333-3333-4333-8333-333333333332";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("combines nested category, price range, availability, discount, warranty, and technical attribute filters", async () => {
    vi.mocked(categoryRepository.findBySlug).mockResolvedValueOnce({
      id: parentCatId,
      name: "Cables",
      slug: "cables",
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
    vi.mocked(categoryRepository.findAllOrdered).mockResolvedValueOnce([
      {
        id: parentCatId,
        name: "Cables",
        slug: "cables",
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
      },
      {
        id: childCatId,
        name: "Audio Cables",
        slug: "audio-cables",
        description: null,
        image: null,
        parentId: parentCatId,
        isActive: true,
        sortOrder: 1,
        metaTitle: null,
        metaDescription: null,
        metaKeywords: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ]);
    vi.mocked(productRepository.findMany).mockResolvedValueOnce([]);
    vi.mocked(productRepository.count).mockResolvedValueOnce(0);

    const attrs = encodeURIComponent(
      JSON.stringify({ connector_type: ["xlr", "3_5mm_aux"] })
    );

    const res = await request(app).get(
      `/api/v1/products?categorySlug=cables&minPrice=500&maxPrice=2000&inStock=true&minDiscount=10&minWarrantyMonths=12&attributes=${attrs}&sort=best_selling`
    );

    expect(res.status).toBe(200);
    expect(productRepository.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        status: ProductStatus.ACTIVE,
        basePrice: { gte: "500", lte: "2000" },
        discountPercent: { gte: "10" },
        warranty: { durationMonths: { gte: 12 } },
        categories: { some: { categoryId: { in: [parentCatId, childCatId] } } },
        variants: {
          some: {
            isActive: true,
            inventory: { quantityOnHand: { gt: 0 } },
          },
        },
        AND: expect.any(Array),
      }),
      0,
      20,
      [{ orderItems: { _count: "desc" } }, { createdAt: "desc" }]
    );
  });

  it("compares products side by side with price, brand, warranty, availability, and comparable attributes", async () => {
    vi.mocked(productRepository.findByIds).mockResolvedValueOnce([
      {
        id: prod1Id,
        name: "Cable A",
        slug: "cable-a",
        sku: "CBL-A",
        modelNumber: "M-1",
        brand: { id: "b1", name: "Polycab", slug: "polycab" },
        basePrice: "499.00",
        compareAtPrice: "699.00",
        discountPercent: "28.00",
        taxRate: "18.00",
        images: [{ url: "https://example.com/a.jpg" }],
        variants: [{ inventory: { quantityOnHand: 15 } }],
        warranty: { durationMonths: 12, warrantyType: "Replacement" },
        specifications: [{ label: "Jacket", value: "Braided", unit: null }],
        attributeValues: [
          {
            attribute: { name: "Cable Length", code: "cable_length", unit: "m", isComparable: true },
            textValue: null,
            numberValue: "2",
            booleanValue: null,
            option: null,
          },
          {
            attribute: { name: "Internal Note", code: "internal", unit: null, isComparable: false },
            textValue: "hidden",
            numberValue: null,
            booleanValue: null,
            option: null,
          },
        ],
      },
      {
        id: prod2Id,
        name: "Cable B",
        slug: "cable-b",
        sku: "CBL-B",
        modelNumber: "M-2",
        brand: { id: "b2", name: "Havells", slug: "havells" },
        basePrice: "799.00",
        compareAtPrice: "999.00",
        discountPercent: "20.00",
        taxRate: "18.00",
        images: [],
        variants: [{ inventory: { quantityOnHand: 0 } }],
        warranty: { durationMonths: 24, warrantyType: "Manufacturer" },
        specifications: [{ label: "Jacket", value: "PVC", unit: null }],
        attributeValues: [],
      },
    ] as never);

    const res = await request(app).get(
      `/api/v1/products/compare?ids=${prod1Id},${prod2Id}`
    );

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
    expect(res.body.data[0].availability).toEqual({ inStock: true, totalStock: 15 });
    expect(res.body.data[0].comparableAttributes).toHaveLength(1);
    expect(res.body.data[1].availability).toEqual({ inStock: false, totalStock: 0 });
  });
});
