import { InventoryMovementType, ProductStatus, type Prisma } from "@prisma/client";
import { AppError } from "../../utils/AppError";
import { buildWhereFilters } from "../../utils/filter";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../utils/pagination";
import { syncProductPrices } from "../../utils/productPrice";
import { withTransaction } from "../../utils/transaction";
import { attributeService } from "../attributes/attributes.service";
import { categoryRepository } from "../categories/categories.repository";
import {
  assertSkusAvailable,
  findSkuOwner,
  nextFreeProductSku,
  previewNextFreeProductSku,
} from "../../utils/productSku";
import { prisma } from "../../config/prisma";
import { productRepository } from "./products.repository";
import type {
  CreateProductDTO,
  ListProductsQuery,
  UpdateProductDTO,
} from "./products.types";

async function assertUniqueProductIdentifiers(
  tx: Prisma.TransactionClient,
  fields: { slug?: string; sku?: string },
  excludeId?: string
): Promise<void> {
  if (fields.slug) {
    const bySlug = await productRepository.findBySlug(fields.slug, tx);
    if (bySlug && bySlug.id !== excludeId) {
      throw new AppError(`Product slug "${fields.slug}" is already in use.`, 409, [
        { field: "slug", message: "Duplicate product slug", code: "DUPLICATE_SLUG" },
      ]);
    }
  }

  if (fields.sku) {
    const bySku = await productRepository.findBySku(fields.sku, tx);
    if (bySku && bySku.id !== excludeId) {
      throw new AppError(`Product SKU "${fields.sku}" is already in use.`, 409, [
        { field: "sku", message: "Duplicate product SKU", code: "DUPLICATE_SKU" },
      ]);
    }
  }
}

/**
 * Gives out "-V1", "-V2"... SKUs for variants left blank, skipping any SKU
 * already taken by this product's other variants.
 */
export function variantSkuPicker(productSku: string, taken: Iterable<string>) {
  const used = new Set([...taken].map((t) => t.trim().toUpperCase()));
  let number = 1;
  return (given?: string): string => {
    const own = given?.trim();
    if (own) return own;
    while (used.has(`${productSku}-V${number}`.toUpperCase())) number++;
    const sku = `${productSku}-V${number}`;
    used.add(sku.toUpperCase());
    return sku;
  };
}

function buildAttributeValueCreateInputs(
  values: Array<{ attributeId: string; value: unknown }> | undefined
) {
  if (!values || values.length === 0) return [];
  return values.map((item) => {
    const v = item.value;
    return {
      attributeId: item.attributeId,
      textValue: typeof v === "string" ? v : null,
      numberValue: typeof v === "number" ? String(v) : null,
      booleanValue: typeof v === "boolean" ? v : null,
      jsonValue: typeof v === "object" && v !== null ? (v as Prisma.InputJsonValue) : undefined,
    };
  });
}

export const productService = {
  async list(query: ListProductsQuery, publicOnly = false) {
    const { page, limit, skip } = parsePagination(query);
    const term = query.search?.trim();

    const searchFilter: Prisma.ProductWhereInput | undefined = term
      ? {
          OR: [
            { name: { contains: term } },
            { sku: { contains: term } },
            { modelNumber: { contains: term } },
            { partNumber: { contains: term } },
            { shortDescription: { contains: term } },
            { brand: { name: { contains: term } } },
            {
              categories: {
                some: {
                  category: { name: { contains: term } },
                },
              },
            },
          ],
        }
      : undefined;

    // Resolve nested category descendants when categorySlug is provided
    let nestedCategoryIds: string[] | undefined;
    if (query.categorySlug) {
      const cat = await categoryRepository.findBySlug(query.categorySlug);
      if (!cat) {
        return {
          items: [],
          pagination: buildPaginationMeta(0, page, limit),
        };
      }
      const allActive = await categoryRepository.findAllOrdered({
        isActive: true,
      });
      const childrenMap = new Map<string, string[]>();
      for (const c of allActive) {
        if (c.parentId) {
          const list = childrenMap.get(c.parentId) ?? [];
          list.push(c.id);
          childrenMap.set(c.parentId, list);
        }
      }
      const ids: string[] = [cat.id];
      const queue: string[] = [cat.id];
      while (queue.length > 0) {
        const curr = queue.shift()!;
        for (const childId of childrenMap.get(curr) ?? []) {
          ids.push(childId);
          queue.push(childId);
        }
      }
      nestedCategoryIds = ids;
    }

    const priceFilter: Prisma.DecimalFilter | undefined =
      query.minPrice !== undefined || query.maxPrice !== undefined
        ? {
            ...(query.minPrice !== undefined && { gte: String(query.minPrice) }),
            ...(query.maxPrice !== undefined && { lte: String(query.maxPrice) }),
          }
        : undefined;

    const attributeAndClauses: Prisma.ProductWhereInput[] = [];
    if (query.attributeCode && query.attributeValue) {
      attributeAndClauses.push({
        attributeValues: {
          some: {
            attribute: { code: query.attributeCode },
            OR: [
              { textValue: query.attributeValue },
              { option: { value: query.attributeValue } },
            ],
          },
        },
      });
    }
    if (query.attributes) {
      for (const [code, values] of Object.entries(query.attributes)) {
        if (values.length > 0) {
          attributeAndClauses.push({
            attributeValues: {
              some: {
                attribute: { code },
                OR: [
                  { textValue: { in: values } },
                  { option: { value: { in: values } } },
                ],
              },
            },
          });
        }
      }
    }

    const where = buildWhereFilters(
      {
        status: publicOnly ? ProductStatus.ACTIVE : query.status,
        brandId: query.brandId,
        isFeatured: query.isFeatured,
        isTrending: query.isTrending,
        isNewArrival: query.isNewArrival,
        ...(priceFilter && { basePrice: priceFilter }),
        ...(query.brandSlug && { brand: { slug: query.brandSlug, isActive: true } }),
        ...(query.categoryId && {
          categories: { some: { categoryId: query.categoryId } },
        }),
        ...(nestedCategoryIds && {
          categories: { some: { categoryId: { in: nestedCategoryIds } } },
        }),
        ...(query.inStock && {
          variants: {
            some: {
              isActive: true,
              inventory: { quantityOnHand: { gt: 0 } },
            },
          },
        }),
        ...(query.minDiscount !== undefined && {
          discountPercent: { gte: String(query.minDiscount) },
        }),
        ...(query.minWarrantyMonths !== undefined && {
          warranty: { durationMonths: { gte: query.minWarrantyMonths } },
        }),
        ...(query.specLabel &&
          query.specValue && {
            specifications: {
              some: {
                label: { equals: query.specLabel },
                value: { contains: query.specValue },
              },
            },
          }),
        ...(attributeAndClauses.length > 0 && { AND: attributeAndClauses }),
      },
      searchFilter as Record<string, unknown> | undefined
    ) as Prisma.ProductWhereInput;

    let orderBy: Prisma.ProductOrderByWithRelationInput[] = [
      { isFeatured: "desc" },
      { createdAt: "desc" },
    ];
    if (query.sort === "newest") {
      orderBy = [{ createdAt: "desc" }];
    } else if (query.sort === "price_asc") {
      orderBy = [{ basePrice: "asc" }];
    } else if (query.sort === "price_desc") {
      orderBy = [{ basePrice: "desc" }];
    } else if (query.sort === "best_selling") {
      orderBy = [{ orderItems: { _count: "desc" } }, { createdAt: "desc" }];
    } else if (query.sort === "popularity") {
      orderBy = [{ reviews: { _count: "desc" } }, { isFeatured: "desc" }];
    } else if (query.sort === "rating") {
      orderBy = [{ reviews: { _count: "desc" } }, { createdAt: "desc" }];
    }

    const [items, total] = await Promise.all([
      productRepository.findMany(where, skip, limit, orderBy),
      productRepository.count(where),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async compareProducts(ids: string[]) {
    if (ids.length === 0) {
      throw new AppError("At least one product ID is required.", 400);
    }

    const products = await productRepository.findByIds(ids);
    return products.map((p) => {
      const totalStock = p.variants.reduce(
        (sum, v) => sum + (v.inventory?.quantityOnHand ?? 0),
        0
      );
      return {
        id: p.id,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        modelNumber: p.modelNumber,
        brand: p.brand,
        basePrice: p.basePrice,
        compareAtPrice: p.compareAtPrice,
        discountPercent: p.discountPercent,
        taxRate: p.taxRate,
        availability: {
          inStock: totalStock > 0,
          totalStock,
        },
        warranty: p.warranty,
        image: p.images[0]?.url ?? null,
        specifications: p.specifications,
        comparableAttributes: p.attributeValues.filter(
          (av) => av.attribute.isComparable
        ),
      };
    });
  },

  async getFeatured(limit = 12) {
    const res = await this.list({ isFeatured: true, page: 1, limit }, true);
    return res.items;
  },

  /** Preview of the SKU the next new product will get, e.g. FDZ-013. */
  async getNextSkus() {
    return [{ prefix: "FDZ", sku: await previewNextFreeProductSku(prisma) }];
  },

  /** Whether a SKU is free; for the admin form's check as you type. */
  async checkSku(sku: string, productId?: string) {
    const owner = await findSkuOwner(prisma, sku, productId);
    return owner
      ? { available: false, usedBy: { id: owner.productId, name: owner.productName, kind: owner.kind } }
      : { available: true };
  },

  async getById(id: string) {
    const product = await productRepository.findById(id);
    if (!product) {
      throw new AppError(`Product "${id}" not found.`, 404, [
        { field: "id", message: "Product not found", code: "NOT_FOUND" },
      ]);
    }
    return product;
  },

  async getBySlugForCustomer(slug: string) {
    const product = await productRepository.findBySlug(slug);
    if (!product || product.status !== ProductStatus.ACTIVE) {
      throw new AppError(`Product "${slug}" not found.`, 404, [
        { field: "slug", message: "Product not found", code: "NOT_FOUND" },
      ]);
    }
    return product;
  },

  async getRelatedBySlug(slug: string) {
    const product = await this.getBySlugForCustomer(slug);
    const categoryIds = product.categories.map((c) => c.categoryId);
    return productRepository.findRelated(
      product.id,
      categoryIds,
      product.brandId
    );
  },

  async create(dto: CreateProductDTO) {
    if (dto.attributeValues && dto.attributeValues.length > 0) {
      await attributeService.validateValuesForCategories(
        dto.categoryIds,
        dto.attributeValues
      );
    }

    return withTransaction(async (tx) => {
      // The next free FDZ-001 number, taken inside this transaction so a
      // failed save gives it back and two saves can never get the same one
      const sku = dto.sku?.trim() || (await nextFreeProductSku(tx));
      await assertUniqueProductIdentifiers(tx, { slug: dto.slug });
      // The product SKU and every style SKU must be new to the whole store
      await assertSkusAvailable(tx, {
        productSku: sku,
        variantSkus: dto.variants.map((v) => v.sku),
      });
      const variantSku = variantSkuPicker(
        sku,
        dto.variants.map((v) => v.sku ?? "").filter(Boolean)
      );

      const primaryCatId = dto.primaryCategoryId ?? dto.categoryIds[0];

      const created = await productRepository.create(
        {
          name: dto.name,
          slug: dto.slug,
          sku,
          modelNumber: dto.modelNumber ?? null,
          partNumber: dto.partNumber ?? null,
          shortDescription: dto.shortDescription ?? null,
          description: dto.description ?? null,
          highlights: dto.highlights ? (dto.highlights as Prisma.InputJsonValue) : undefined,
          brand: dto.brandId ? { connect: { id: dto.brandId } } : undefined,
          basePrice: String(dto.basePrice),
          compareAtPrice:
            dto.compareAtPrice !== undefined && dto.compareAtPrice !== null
              ? String(dto.compareAtPrice)
              : null,
          discountPercent:
            dto.discountPercent !== undefined && dto.discountPercent !== null
              ? String(dto.discountPercent)
              : null,
          costPrice:
            dto.costPrice !== undefined && dto.costPrice !== null
              ? String(dto.costPrice)
              : null,
          taxRate: String(dto.taxRate ?? 0),
          hsnCode: dto.hsnCode ?? null,
          status: dto.status ?? ProductStatus.DRAFT,
          isFeatured: dto.isFeatured ?? false,
          isTrending: dto.isTrending ?? false,
          isNewArrival: dto.isNewArrival ?? false,
          weightKg:
            dto.weightKg !== undefined && dto.weightKg !== null
              ? String(dto.weightKg)
              : null,
          dimensions: dto.dimensions
            ? (dto.dimensions as Prisma.InputJsonValue)
            : undefined,
          shippingInfo: dto.shippingInfo ?? null,
          ...(dto.manufacturerImages && {
            manufacturerImages: dto.manufacturerImages as Prisma.InputJsonValue,
          }),
          metaTitle: dto.metaTitle ?? null,
          metaDescription: dto.metaDescription ?? null,
          metaKeywords: dto.metaKeywords ?? null,
          categories: {
            create: dto.categoryIds.map((categoryId, idx) => ({
              categoryId,
              isPrimary: categoryId === primaryCatId,
              sortOrder: idx,
            })),
          },
          variants: {
            create: dto.variants.map((v, idx) => {
              const initialStock = v.initialStock ?? 0;
              return {
                sku: variantSku(v.sku),
                name: v.name,
                price: String(v.price),
                compareAtPrice:
                  v.compareAtPrice !== undefined && v.compareAtPrice !== null
                    ? String(v.compareAtPrice)
                    : null,
                costPrice:
                  v.costPrice !== undefined && v.costPrice !== null
                    ? String(v.costPrice)
                    : null,
                barcode: v.barcode ?? null,
                isDefault: v.isDefault ?? idx === 0,
                isActive: v.isActive ?? true,
                options: v.options
                  ? (v.options as Prisma.InputJsonValue)
                  : undefined,
                inventory: {
                  create: {
                    quantityOnHand: initialStock,
                    quantityReserved: 0,
                    reorderLevel: v.reorderLevel ?? 5,
                    warehouseLocation: v.warehouseLocation ?? null,
                    ...(initialStock > 0
                      ? {
                          movements: {
                            create: {
                              type: InventoryMovementType.RESTOCK,
                              quantityDelta: initialStock,
                              referenceType: "PRODUCT_CREATE",
                              notes: "Initial stock on product creation",
                            },
                          },
                        }
                      : {}),
                  },
                },
              };
            }),
          },
          ...(dto.images &&
            dto.images.length > 0 && {
              images: {
                create: dto.images.map((img, idx) => ({
                  url: img.url,
                  altText: img.altText ?? null,
                  isPrimary: img.isPrimary ?? idx === 0,
                  sortOrder: img.sortOrder ?? idx,
                })),
              },
            }),
          ...(dto.videos &&
            dto.videos.length > 0 && {
              videos: {
                create: dto.videos.map(({ url }, sortOrder) => ({
                  url,
                  sortOrder,
                })),
              },
            }),
          ...(dto.specifications &&
            dto.specifications.length > 0 && {
              specifications: {
                create: dto.specifications.map((spec, idx) => ({
                  groupName: spec.groupName ?? "General",
                  label: spec.label,
                  value: spec.value,
                  unit: spec.unit ?? null,
                  sortOrder: spec.sortOrder ?? idx,
                })),
              },
            }),
          ...(dto.warranty && {
            warranty: {
              create: {
                durationMonths: dto.warranty.durationMonths,
                warrantyType: dto.warranty.warrantyType,
                coverageDetails: dto.warranty.coverageDetails ?? null,
                termsUrl: dto.warranty.termsUrl ?? null,
              },
            },
          }),
          ...(dto.documents &&
            dto.documents.length > 0 && {
              documents: {
                create: dto.documents.map((doc, idx) => ({
                  title: doc.title,
                  documentType: doc.documentType ?? "DATASHEET",
                  fileUrl: doc.fileUrl,
                  fileSizeBytes: doc.fileSizeBytes ?? null,
                  sortOrder: doc.sortOrder ?? idx,
                })),
              },
            }),
          ...(dto.attributeValues &&
            dto.attributeValues.length > 0 && {
              attributeValues: {
                create: buildAttributeValueCreateInputs(dto.attributeValues),
              },
            }),
          ...(dto.quantityDiscounts &&
            dto.quantityDiscounts.length > 0 && {
              quantityDiscounts: {
                create: dto.quantityDiscounts.map((t) => ({
                  minQuantity: t.minQuantity,
                  discountPercent: String(t.discountPercent),
                })),
              },
            }),
          ...(dto.relatedProductIds &&
            dto.relatedProductIds.length > 0 && {
              relatedProducts: {
                create: Array.from(new Set(dto.relatedProductIds)).map(
                  (relatedProductId, sortOrder) => ({
                    relatedProductId,
                    sortOrder,
                  })
                ),
              },
            }),
        },
        tx
      );
      // Card, product page and cart must show the same price
      if (await syncProductPrices(tx, created.id)) {
        return productRepository.update(created.id, {}, tx);
      }
      return created;
    });
  },

  async update(id: string, dto: UpdateProductDTO) {
    const existing = await productRepository.findById(id);
    if (!existing) {
      throw new AppError(`Product "${id}" not found.`, 404, [
        { field: "id", message: "Product not found", code: "NOT_FOUND" },
      ]);
    }

    const effectiveCategoryIds =
      dto.categoryIds ?? existing.categories.map((c) => c.categoryId);

    if (dto.attributeValues && dto.attributeValues.length > 0) {
      await attributeService.validateValuesForCategories(
        effectiveCategoryIds,
        dto.attributeValues
      );
    }

    return withTransaction(async (tx) => {
      await assertUniqueProductIdentifiers(tx, { slug: dto.slug }, id);
      // SKUs may stay on this product, but not clash with any other product
      await assertSkusAvailable(
        tx,
        { productSku: dto.sku, variantSkus: dto.variants?.map((v) => v.sku) },
        id
      );

      const primaryCatId = dto.primaryCategoryId ?? effectiveCategoryIds[0];

      if (dto.variants && dto.variants.length > 0) {
        const variantSku = variantSkuPicker(dto.sku?.trim() || existing.sku, [
          ...existing.variants.map((ev) => ev.sku),
          ...dto.variants.map((v) => v.sku ?? "").filter(Boolean),
        ]);
        const keepIds = new Set(
          dto.variants.map((v) => v.id).filter((vid): vid is string => Boolean(vid))
        );
        const removed = existing.variants.filter((ev) => !keepIds.has(ev.id));
        if (removed.length > 0) {
          // Past orders keep their own copy of the variant name, SKU and price
          await tx.productVariant.deleteMany({
            where: { id: { in: removed.map((r) => r.id) } },
          });
        }
        for (let idx = 0; idx < dto.variants.length; idx++) {
          const v = dto.variants[idx];
          const compareVal =
            v.compareAtPrice !== undefined && v.compareAtPrice !== null
              ? String(v.compareAtPrice)
              : null;
          if (v.id) {
            await tx.productVariant.update({
              where: { id: v.id, productId: id },
              data: {
                sku: v.sku?.trim() || undefined,
                name: v.name,
                ...(v.options !== undefined && {
                  options: v.options as Prisma.InputJsonValue,
                }),
                price: String(v.price),
                compareAtPrice: compareVal,
                isDefault: v.isDefault ?? idx === 0,
                ...(v.isActive !== undefined && { isActive: v.isActive }),
                ...(v.initialStock !== undefined && {
                  inventory: {
                    upsert: {
                      create: { quantityOnHand: v.initialStock },
                      update: { quantityOnHand: v.initialStock },
                    },
                  },
                }),
              },
            });
          } else {
            const initialStock = v.initialStock ?? 0;
            await tx.productVariant.create({
              data: {
                productId: id,
                sku: variantSku(v.sku),
                name: v.name,
                ...(v.options !== undefined && {
                  options: v.options as Prisma.InputJsonValue,
                }),
                price: String(v.price),
                compareAtPrice: compareVal,
                isDefault: v.isDefault ?? idx === 0,
                isActive: v.isActive ?? true,
                inventory: {
                  create: {
                    quantityOnHand: initialStock,
                  },
                },
              },
            });
          }
        }
      }

      const updated = await productRepository.update(
        id,
        {
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.slug !== undefined && { slug: dto.slug }),
          ...(dto.sku?.trim() && { sku: dto.sku.trim() }),
          ...(dto.modelNumber !== undefined && { modelNumber: dto.modelNumber }),
          ...(dto.partNumber !== undefined && { partNumber: dto.partNumber }),
          ...(dto.shortDescription !== undefined && {
            shortDescription: dto.shortDescription,
          }),
          ...(dto.description !== undefined && { description: dto.description }),
          ...(dto.highlights !== undefined && {
            highlights: dto.highlights as Prisma.InputJsonValue,
          }),
          ...(dto.brandId !== undefined && {
            brand: dto.brandId
              ? { connect: { id: dto.brandId } }
              : { disconnect: true },
          }),
          ...(dto.basePrice !== undefined && { basePrice: String(dto.basePrice) }),
          ...(dto.compareAtPrice !== undefined && {
            compareAtPrice:
              dto.compareAtPrice !== null ? String(dto.compareAtPrice) : null,
          }),
          ...(dto.discountPercent !== undefined && {
            discountPercent:
              dto.discountPercent !== null ? String(dto.discountPercent) : null,
          }),
          ...(dto.taxRate !== undefined && { taxRate: String(dto.taxRate) }),
          ...(dto.hsnCode !== undefined && { hsnCode: dto.hsnCode }),
          ...(dto.status !== undefined && { status: dto.status }),
          ...(dto.isFeatured !== undefined && { isFeatured: dto.isFeatured }),
          ...(dto.isTrending !== undefined && { isTrending: dto.isTrending }),
          ...(dto.isNewArrival !== undefined && { isNewArrival: dto.isNewArrival }),
          ...(dto.weightKg !== undefined && {
            weightKg: dto.weightKg !== null ? String(dto.weightKg) : null,
          }),
          ...(dto.dimensions !== undefined && {
            dimensions: dto.dimensions
              ? (dto.dimensions as Prisma.InputJsonValue)
              : undefined,
          }),
          ...(dto.manufacturerImages !== undefined && {
            manufacturerImages: dto.manufacturerImages as Prisma.InputJsonValue,
          }),
          ...(dto.shippingInfo !== undefined && {
            shippingInfo: dto.shippingInfo,
          }),
          ...(dto.metaTitle !== undefined && { metaTitle: dto.metaTitle }),
          ...(dto.metaDescription !== undefined && {
            metaDescription: dto.metaDescription,
          }),
          ...(dto.metaKeywords !== undefined && {
            metaKeywords: dto.metaKeywords,
          }),
          ...(dto.categoryIds !== undefined && {
            categories: {
              deleteMany: {},
              create: dto.categoryIds.map((categoryId, idx) => ({
                categoryId,
                isPrimary: categoryId === primaryCatId,
                sortOrder: idx,
              })),
            },
          }),
          ...(dto.images !== undefined && {
            images: {
              deleteMany: {},
              create: dto.images.map((img, idx) => ({
                url: img.url,
                altText: img.altText ?? null,
                isPrimary: img.isPrimary ?? idx === 0,
                sortOrder: img.sortOrder ?? idx,
              })),
            },
          }),
          ...(dto.videos !== undefined && {
            videos: {
              deleteMany: {},
              create: dto.videos.map(({ url }, sortOrder) => ({
                url,
                sortOrder,
              })),
            },
          }),
          ...(dto.specifications !== undefined && {
            specifications: {
              deleteMany: {},
              create: dto.specifications.map((spec, idx) => ({
                groupName: spec.groupName ?? "General",
                label: spec.label,
                value: spec.value,
                unit: spec.unit ?? null,
                sortOrder: spec.sortOrder ?? idx,
              })),
            },
          }),
          ...(dto.attributeValues !== undefined && {
            attributeValues: {
              deleteMany: {},
              create: buildAttributeValueCreateInputs(dto.attributeValues),
            },
          }),
          ...(dto.quantityDiscounts !== undefined && {
            quantityDiscounts: {
              deleteMany: {},
              create: dto.quantityDiscounts.map((t) => ({
                minQuantity: t.minQuantity,
                discountPercent: String(t.discountPercent),
              })),
            },
          }),
          ...(dto.relatedProductIds !== undefined && {
            relatedProducts: {
              deleteMany: {},
              create: Array.from(new Set(dto.relatedProductIds))
                .filter((relatedId) => relatedId !== id)
                .map((relatedProductId, sortOrder) => ({
                  relatedProductId,
                  sortOrder,
                })),
            },
          }),
          ...(dto.warranty !== undefined && {
            warranty: dto.warranty
              ? {
                  upsert: {
                    create: {
                      durationMonths: dto.warranty.durationMonths,
                      warrantyType: dto.warranty.warrantyType,
                      coverageDetails: dto.warranty.coverageDetails ?? null,
                      termsUrl: dto.warranty.termsUrl ?? null,
                    },
                    update: {
                      durationMonths: dto.warranty.durationMonths,
                      warrantyType: dto.warranty.warrantyType,
                      coverageDetails: dto.warranty.coverageDetails ?? null,
                      termsUrl: dto.warranty.termsUrl ?? null,
                    },
                  },
                }
              : existing.warranty
              ? { delete: true }
              : undefined,
          }),
        },
        tx
      );
      // Card, product page and cart must show the same price
      if (await syncProductPrices(tx, updated.id)) {
        return productRepository.update(updated.id, {}, tx);
      }
      return updated;
    });
  },

  /** Past orders keep their own copy of the name, SKU and price. */
  async remove(id: string) {
    await this.getById(id);
    return productRepository.delete(id);
  },

  updateStatus(id: string, status: ProductStatus) {
    return this.update(id, { status });
  },

  reorderImages(productId: string, orderedImageIds: string[]) {
    return withTransaction(async (tx) => {
      const existing = await productRepository.findById(productId, tx);
      if (!existing) {
        throw new AppError(`Product "${productId}" not found.`, 404);
      }

      await Promise.all(
        orderedImageIds.map((imageId, index) =>
          productRepository.updateImageOrder(imageId, index, tx)
        )
      );

      return productRepository.findById(productId, tx);
    });
  },

  deleteImage(productId: string, imageId: string) {
    return withTransaction(async (tx) => {
      const img = await productRepository.findImageById(imageId, productId, tx);
      if (!img) {
        throw new AppError(`Image "${imageId}" not found for product.`, 404);
      }
      return productRepository.deleteImage(imageId, tx);
    });
  },

  async bulkImport(products: CreateProductDTO[]) {
    const created: Array<{ id: string; sku: string; slug: string }> = [];
    const errors: Array<{ index: number; sku: string; message: string }> = [];

    for (let i = 0; i < products.length; i++) {
      const item = products[i];
      try {
        const result = await this.create(item);
        created.push({ id: result.id, sku: result.sku, slug: result.slug });
      } catch (err) {
        errors.push({
          index: i,
          sku: item.sku ?? "",
          message: err instanceof Error ? err.message : "Import failed",
        });
      }
    }

    return {
      importedCount: created.length,
      failedCount: errors.length,
      created,
      errors,
    };
  },

  async bulkExport() {
    const { items } = await this.list({ page: 1, limit: 100 }, false);
    return items.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      sku: p.sku,
      modelNumber: p.modelNumber,
      partNumber: p.partNumber,
      brand: p.brand?.name ?? null,
      basePrice: p.basePrice,
      compareAtPrice: p.compareAtPrice,
      taxRate: p.taxRate,
      hsnCode: p.hsnCode,
      status: p.status,
      categories: p.categories.map((c) => c.category.slug),
      variantCount: p.variants.length,
    }));
  },
};
