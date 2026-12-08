import { AttributeInputType, type Prisma } from "@prisma/client";
import { AppError, type ApiFieldError } from "../../utils/AppError";
import { buildWhereFilters } from "../../utils/filter";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../utils/pagination";
import { buildSearchFilter } from "../../utils/search";
import { withTransaction } from "../../utils/transaction";
import { categoryRepository } from "../categories/categories.repository";
import { attributeRepository } from "./attributes.repository";
import type {
  AttributeValueInput,
  CreateAttributeDTO,
  ListAttributesQuery,
  UpdateAttributeDTO,
} from "./attributes.types";

type AttributeWithRelations = NonNullable<
  Awaited<ReturnType<typeof attributeRepository.findById>>
>;

function assertOptionsForSelectType(
  inputType: AttributeInputType,
  options?: Array<{ label: string; value: string }>
) {
  const needsOptions =
    inputType === AttributeInputType.SELECT ||
    inputType === AttributeInputType.MULTI_SELECT;

  if (needsOptions && (!options || options.length === 0)) {
    throw new AppError(
      `At least one option is required for ${inputType} attributes.`,
      400,
      [{ field: "options", message: "Options are required", code: "OPTIONS_REQUIRED" }]
    );
  }
}

function validateSingleAttributeValue(
  attr: AttributeWithRelations,
  rawValue: unknown
): ApiFieldError | null {
  const isEmpty =
    rawValue === undefined ||
    rawValue === null ||
    (typeof rawValue === "string" && rawValue.trim() === "") ||
    (Array.isArray(rawValue) && rawValue.length === 0);

  if (isEmpty) {
    if (attr.isRequired) {
      return {
        field: attr.code,
        message: `${attr.name} is required.`,
        code: "ATTRIBUTE_REQUIRED",
      };
    }
    return null;
  }

  switch (attr.inputType) {
    case AttributeInputType.TEXT: {
      if (typeof rawValue !== "string") {
        return {
          field: attr.code,
          message: `${attr.name} must be a text string.`,
          code: "INCOMPATIBLE_ATTRIBUTE_VALUE",
        };
      }
      return null;
    }

    case AttributeInputType.NUMBER: {
      if (typeof rawValue !== "number" || !Number.isFinite(rawValue)) {
        return {
          field: attr.code,
          message: `${attr.name} must be a valid number.`,
          code: "INCOMPATIBLE_ATTRIBUTE_VALUE",
        };
      }
      return null;
    }

    case AttributeInputType.MEASUREMENT: {
      const validNumber =
        typeof rawValue === "number" && Number.isFinite(rawValue);
      const validObj =
        typeof rawValue === "object" &&
        rawValue !== null &&
        typeof (rawValue as { value?: unknown }).value === "number" &&
        Number.isFinite((rawValue as { value: number }).value);

      if (!validNumber && !validObj) {
        return {
          field: attr.code,
          message: `${attr.name} must be a numeric measurement${attr.unit ? ` (${attr.unit})` : ""}.`,
          code: "INCOMPATIBLE_ATTRIBUTE_VALUE",
        };
      }
      return null;
    }

    case AttributeInputType.BOOLEAN: {
      if (typeof rawValue !== "boolean") {
        return {
          field: attr.code,
          message: `${attr.name} must be a boolean (true/false).`,
          code: "INCOMPATIBLE_ATTRIBUTE_VALUE",
        };
      }
      return null;
    }

    case AttributeInputType.SELECT: {
      if (typeof rawValue !== "string") {
        return {
          field: attr.code,
          message: `${attr.name} must be a single option value.`,
          code: "INCOMPATIBLE_ATTRIBUTE_VALUE",
        };
      }
      const allowed = new Set(attr.options.map((o) => o.value));
      if (!allowed.has(rawValue)) {
        return {
          field: attr.code,
          message: `Invalid option "${rawValue}" for ${attr.name}.`,
          code: "INVALID_ATTRIBUTE_OPTION",
        };
      }
      return null;
    }

    case AttributeInputType.MULTI_SELECT: {
      if (!Array.isArray(rawValue)) {
        return {
          field: attr.code,
          message: `${attr.name} must be an array of option values.`,
          code: "INCOMPATIBLE_ATTRIBUTE_VALUE",
        };
      }
      const allowed = new Set(attr.options.map((o) => o.value));
      const invalid = rawValue.filter(
        (v) => typeof v !== "string" || !allowed.has(v)
      );
      if (invalid.length > 0) {
        return {
          field: attr.code,
          message: `Invalid option(s) for ${attr.name}: ${invalid.join(", ")}.`,
          code: "INVALID_ATTRIBUTE_OPTION",
        };
      }
      return null;
    }
  }
}

export const attributeService = {
  async list(query: ListAttributesQuery) {
    const { page, limit, skip } = parsePagination(query);
    const searchFilter = buildSearchFilter(query.search, ["name", "code"]);
    const where = buildWhereFilters(
      {
        inputType: query.inputType,
        isFilterable: query.isFilterable,
        isComparable: query.isComparable,
        ...(query.categoryId
          ? { categories: { some: { categoryId: query.categoryId } } }
          : {}),
      },
      searchFilter
    ) as Prisma.CategoryAttributeWhereInput;

    const [items, total] = await Promise.all([
      attributeRepository.findMany(where, skip, limit),
      attributeRepository.count(where),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async getById(id: string) {
    const attr = await attributeRepository.findById(id);
    if (!attr) {
      throw new AppError(`Attribute "${id}" not found.`, 404, [
        { field: "id", message: "Attribute not found", code: "NOT_FOUND" },
      ]);
    }
    return attr;
  },

  getByCategoryIds(categoryIds: string[]) {
    return attributeRepository.findByCategoryIds(categoryIds, false);
  },

  async getCustomerFiltersByCategorySlug(slug: string) {
    const category = await categoryRepository.findBySlug(slug);
    if (!category || !category.isActive) {
      throw new AppError(`Category "${slug}" not found.`, 404, [
        { field: "slug", message: "Category not found", code: "NOT_FOUND" },
      ]);
    }

    const attributes = await attributeRepository.findByCategoryIds(
      [category.id],
      true
    );

    return {
      category: { id: category.id, name: category.name, slug: category.slug },
      filters: attributes,
    };
  },

  async validateValuesForCategories(
    categoryIds: string[],
    values: AttributeValueInput[]
  ) {
    const attributes = await attributeRepository.findByCategoryIds(
      categoryIds,
      false
    );
    const byId = new Map(attributes.map((a) => [a.id, a]));
    const valueMap = new Map(values.map((v) => [v.attributeId, v.value]));
    const errors: ApiFieldError[] = [];

    // Reject values for attributes that do not belong to the selected categories
    for (const submitted of values) {
      if (!byId.has(submitted.attributeId)) {
        errors.push({
          field: submitted.attributeId,
          message: `Attribute "${submitted.attributeId}" is not valid for the selected categories.`,
          code: "ATTRIBUTE_NOT_IN_CATEGORY",
        });
      }
    }

    for (const attr of attributes) {
      const err = validateSingleAttributeValue(attr, valueMap.get(attr.id));
      if (err) {
        errors.push(err);
      }
    }

    if (errors.length > 0) {
      throw new AppError(
        "Incompatible or missing category attribute values.",
        400,
        errors
      );
    }

    return { valid: true, validatedCount: values.length };
  },

  create(dto: CreateAttributeDTO) {
    assertOptionsForSelectType(dto.inputType, dto.options);

    return withTransaction(async (tx) => {
      const existing = await attributeRepository.findByCode(dto.code, tx);
      if (existing) {
        throw new AppError(`Attribute code "${dto.code}" already exists.`, 409, [
          { field: "code", message: "Duplicate attribute code", code: "DUPLICATE_CODE" },
        ]);
      }

      return attributeRepository.create(
        {
          name: dto.name,
          code: dto.code,
          inputType: dto.inputType,
          unit: dto.unit ?? null,
          isRequired: dto.isRequired ?? false,
          isFilterable: dto.isFilterable ?? true,
          isComparable: dto.isComparable ?? true,
          sortOrder: dto.sortOrder ?? 0,
          categories: {
            create: dto.categoryIds.map((categoryId) => ({ categoryId })),
          },
          ...(dto.options && dto.options.length > 0
            ? {
                options: {
                  create: dto.options.map((opt, idx) => ({
                    label: opt.label,
                    value: opt.value,
                    sortOrder: opt.sortOrder ?? idx,
                  })),
                },
              }
            : {}),
        },
        tx
      );
    });
  },

  update(id: string, dto: UpdateAttributeDTO) {
    return withTransaction(async (tx) => {
      const existing = await attributeRepository.findById(id, tx);
      if (!existing) {
        throw new AppError(`Attribute "${id}" not found.`, 404, [
          { field: "id", message: "Attribute not found", code: "NOT_FOUND" },
        ]);
      }

      if (dto.code && dto.code !== existing.code) {
        const byCode = await attributeRepository.findByCode(dto.code, tx);
        if (byCode && byCode.id !== id) {
          throw new AppError(`Attribute code "${dto.code}" already exists.`, 409, [
            { field: "code", message: "Duplicate attribute code", code: "DUPLICATE_CODE" },
          ]);
        }
      }

      const nextInputType = dto.inputType ?? existing.inputType;
      if (dto.options !== undefined || dto.inputType !== undefined) {
        const effectiveOptions =
          dto.options !== undefined ? dto.options : existing.options;
        assertOptionsForSelectType(nextInputType, effectiveOptions);
      }

      return attributeRepository.update(
        id,
        {
          ...(dto.name !== undefined && { name: dto.name }),
          ...(dto.code !== undefined && { code: dto.code }),
          ...(dto.inputType !== undefined && { inputType: dto.inputType }),
          ...(dto.unit !== undefined && { unit: dto.unit }),
          ...(dto.isRequired !== undefined && { isRequired: dto.isRequired }),
          ...(dto.isFilterable !== undefined && { isFilterable: dto.isFilterable }),
          ...(dto.isComparable !== undefined && { isComparable: dto.isComparable }),
          ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
          ...(dto.categoryIds !== undefined && {
            categories: {
              deleteMany: {},
              create: dto.categoryIds.map((categoryId) => ({ categoryId })),
            },
          }),
          ...(dto.options !== undefined && {
            options: {
              deleteMany: {},
              create: dto.options.map((opt, idx) => ({
                label: opt.label,
                value: opt.value,
                sortOrder: opt.sortOrder ?? idx,
              })),
            },
          }),
        },
        tx
      );
    });
  },

  remove(id: string) {
    return withTransaction(async (tx) => {
      const existing = await attributeRepository.findById(id, tx);
      if (!existing) {
        throw new AppError(`Attribute "${id}" not found.`, 404, [
          { field: "id", message: "Attribute not found", code: "NOT_FOUND" },
        ]);
      }
      return attributeRepository.delete(id, tx);
    });
  },
};
