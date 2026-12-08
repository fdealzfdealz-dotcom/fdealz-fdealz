import type { Prisma } from "@prisma/client";
import { AppError } from "../../utils/AppError";
import { buildWhereFilters } from "../../utils/filter";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../utils/pagination";
import { buildSearchFilter } from "../../utils/search";
import { withTransaction } from "../../utils/transaction";
import { brandRepository } from "./brands.repository";
import type {
  CreateBrandDTO,
  ListBrandsQuery,
  UpdateBrandDTO,
} from "./brands.types";

async function assertUniqueBrandFields(
  tx: Prisma.TransactionClient,
  fields: { slug?: string; name?: string },
  excludeId?: string
): Promise<void> {
  if (fields.slug) {
    const bySlug = await brandRepository.findBySlug(fields.slug, tx);
    if (bySlug && bySlug.id !== excludeId) {
      throw new AppError(`Brand slug "${fields.slug}" is already in use.`, 409, [
        { field: "slug", message: "Duplicate brand slug", code: "DUPLICATE_SLUG" },
      ]);
    }
  }

  if (fields.name) {
    const byName = await brandRepository.findByName(fields.name, tx);
    if (byName && byName.id !== excludeId) {
      throw new AppError(`Brand name "${fields.name}" is already in use.`, 409, [
        { field: "name", message: "Duplicate brand name", code: "DUPLICATE_NAME" },
      ]);
    }
  }
}

export const brandService = {
  async list(query: ListBrandsQuery) {
    const { page, limit, skip } = parsePagination(query);
    const searchFilter = buildSearchFilter(query.search, [
      "name",
      "slug",
      "description",
    ]);
    const where = buildWhereFilters(
      { isActive: query.isActive },
      searchFilter
    ) as Prisma.BrandWhereInput;

    const [items, total] = await Promise.all([
      brandRepository.findMany(where, skip, limit),
      brandRepository.count(where),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async getById(id: string) {
    const brand = await brandRepository.findById(id);
    if (!brand) {
      throw new AppError(`Brand "${id}" not found.`, 404, [
        { field: "id", message: "Brand not found", code: "NOT_FOUND" },
      ]);
    }
    return brand;
  },

  async getBySlug(slug: string) {
    const brand = await brandRepository.findBySlug(slug);
    if (!brand || !brand.isActive) {
      throw new AppError(`Brand "${slug}" not found.`, 404, [
        { field: "slug", message: "Brand not found", code: "NOT_FOUND" },
      ]);
    }
    return brand;
  },

  create(dto: CreateBrandDTO) {
    return withTransaction(async (tx) => {
      await assertUniqueBrandFields(tx, { slug: dto.slug, name: dto.name });

      return brandRepository.create(
        {
          name: dto.name,
          slug: dto.slug,
          logoUrl: dto.logoUrl ?? null,
          description: dto.description ?? null,
          websiteUrl: dto.websiteUrl ?? null,
          isActive: dto.isActive ?? true,
          metaTitle: dto.metaTitle ?? null,
          metaDescription: dto.metaDescription ?? null,
          metaKeywords: dto.metaKeywords ?? null,
        },
        tx
      );
    });
  },

  update(id: string, dto: UpdateBrandDTO) {
    return withTransaction(async (tx) => {
      const existing = await brandRepository.findById(id, tx);
      if (!existing) {
        throw new AppError(`Brand "${id}" not found.`, 404, [
          { field: "id", message: "Brand not found", code: "NOT_FOUND" },
        ]);
      }

      await assertUniqueBrandFields(
        tx,
        { slug: dto.slug, name: dto.name },
        id
      );

      return brandRepository.update(id, dto, tx);
    });
  },

  toggleStatus(id: string, isActive: boolean) {
    return this.update(id, { isActive });
  },

  remove(id: string) {
    return withTransaction(async (tx) => {
      const existing = await brandRepository.findById(id, tx);
      if (!existing) {
        throw new AppError(`Brand "${id}" not found.`, 404, [
          { field: "id", message: "Brand not found", code: "NOT_FOUND" },
        ]);
      }

      const productCount = await brandRepository.countProducts(id, tx);
      if (productCount > 0) {
        throw new AppError(
          "Cannot delete a brand that has assigned products.",
          400,
          [
            {
              field: "id",
              message: "Reassign or remove products from this brand first",
              code: "HAS_PRODUCTS",
            },
          ]
        );
      }

      return brandRepository.delete(id, tx);
    });
  },
};
