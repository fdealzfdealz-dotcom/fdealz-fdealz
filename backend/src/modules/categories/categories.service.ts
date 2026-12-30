import type { Category, Prisma } from "@prisma/client";
import { AppError } from "../../utils/AppError";
import { appCache } from "../../utils/cache";
import { buildWhereFilters } from "../../utils/filter";
import {
  buildPaginationMeta,
  parsePagination,
} from "../../utils/pagination";
import { buildSearchFilter } from "../../utils/search";
import { withTransaction } from "../../utils/transaction";
import { categoryRepository } from "./categories.repository";
import type {
  CategoryBreadcrumb,
  CategoryTreeNode,
  CreateCategoryDTO,
  ListCategoriesQuery,
  MoveCategoryDTO,
  ReorderCategoryDTO,
  UpdateCategoryDTO,
} from "./categories.types";

const CACHE_PREFIX = "categories:";
/** Short, so edits made by another server process also appear quickly. */
const CACHE_TTL_MS = 15_000;

function invalidateCategoryCache(): void {
  appCache.invalidateByPrefix(CACHE_PREFIX);
}

async function assertNoCategoryCycle(
  tx: Prisma.TransactionClient,
  categoryId: string,
  proposedParentId: string | null | undefined
): Promise<void> {
  if (!proposedParentId) {
    return;
  }

  if (proposedParentId === categoryId) {
    throw new AppError("A category cannot be its own parent.", 400, [
      { field: "parentId", message: "Self-parenting is not allowed", code: "CATEGORY_CYCLE" },
    ]);
  }

  const visited = new Set<string>([categoryId]);
  let currentParentId: string | null = proposedParentId;

  while (currentParentId) {
    if (visited.has(currentParentId)) {
      throw new AppError(
        "Circular category hierarchy detected: cannot move a category inside its own descendants.",
        400,
        [{ field: "parentId", message: "Circular reference detected", code: "CATEGORY_CYCLE" }]
      );
    }
    visited.add(currentParentId);

    const parent = await categoryRepository.findParentLink(currentParentId, tx);
    if (!parent) {
      throw new AppError(
        `Parent category "${currentParentId}" not found.`,
        404,
        [{ field: "parentId", message: "Parent category does not exist", code: "NOT_FOUND" }]
      );
    }

    currentParentId = parent.parentId;
  }
}

async function assertUniqueSlug(
  tx: Prisma.TransactionClient,
  slug: string,
  excludeCategoryId?: string
): Promise<void> {
  const existing = await categoryRepository.findBySlug(slug, tx);
  if (existing && existing.id !== excludeCategoryId) {
    throw new AppError(`Category slug "${slug}" is already in use.`, 409, [
      { field: "slug", message: "Duplicate category slug", code: "DUPLICATE_SLUG" },
    ]);
  }
}

/** A category whose parent is not in the list (parent disabled) is left out. */
function buildCategoryTree(categories: Category[]): CategoryTreeNode[] {
  const nodeMap = new Map<string, CategoryTreeNode>();
  const roots: CategoryTreeNode[] = [];

  for (const cat of categories) {
    nodeMap.set(cat.id, {
      ...cat,
      fullPath: cat.slug,
      depth: 0,
      productCount: 0,
      children: [],
    });
  }

  for (const node of nodeMap.values()) {
    if (!node.parentId) {
      roots.push(node);
    } else {
      nodeMap.get(node.parentId)?.children.push(node);
    }
  }

  function assignPaths(nodes: CategoryTreeNode[], parentPath: string, depth: number) {
    for (const node of nodes) {
      node.depth = depth;
      node.fullPath = parentPath ? `${parentPath}/${node.slug}` : node.slug;
      if (node.children.length > 0) {
        assignPaths(node.children, node.fullPath, depth + 1);
      }
    }
  }

  assignPaths(roots, "", 0);
  return roots;
}

/**
 * Sets productCount on every node: the distinct active products in the
 * category or any subcategory, the same set its category page lists.
 */
function assignProductCounts(
  roots: CategoryTreeNode[],
  links: Array<{ productId: string; categoryId: string }>,
  field: "productCount" | "totalProductCount" = "productCount"
): void {
  const productsByCategory = new Map<string, string[]>();
  for (const { productId, categoryId } of links) {
    const list = productsByCategory.get(categoryId) ?? [];
    list.push(productId);
    productsByCategory.set(categoryId, list);
  }

  function count(node: CategoryTreeNode): Set<string> {
    const ids = new Set(productsByCategory.get(node.id));
    for (const child of node.children) {
      for (const id of count(child)) ids.add(id);
    }
    node[field] = ids.size;
    return ids;
  }

  roots.forEach(count);
}

function collectDescendantIds(
  rootId: string,
  allCategories: Category[]
): string[] {
  const childrenByParent = new Map<string, string[]>();
  for (const cat of allCategories) {
    if (cat.parentId) {
      const list = childrenByParent.get(cat.parentId) ?? [];
      list.push(cat.id);
      childrenByParent.set(cat.parentId, list);
    }
  }

  const collected: string[] = [rootId];
  const queue: string[] = [rootId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    const children = childrenByParent.get(current) ?? [];
    for (const childId of children) {
      collected.push(childId);
      queue.push(childId);
    }
  }

  return collected;
}

function buildAncestorBreadcrumbs(
  target: Category,
  allCategories: Category[]
): CategoryBreadcrumb[] {
  const byId = new Map<string, Category>(allCategories.map((c) => [c.id, c]));
  const chain: Category[] = [];
  let cursor: Category | undefined = target;
  const seen = new Set<string>();

  while (cursor && !seen.has(cursor.id)) {
    seen.add(cursor.id);
    chain.unshift(cursor);
    cursor = cursor.parentId ? byId.get(cursor.parentId) : undefined;
  }

  let runningPath = "";
  return chain.map((cat) => {
    runningPath = runningPath ? `${runningPath}/${cat.slug}` : cat.slug;
    return {
      id: cat.id,
      name: cat.name,
      slug: cat.slug,
      fullPath: runningPath,
    };
  });
}

export const categoryService = {
  async list(query: ListCategoriesQuery) {
    const { page, limit, skip } = parsePagination(query);
    const searchFilter = buildSearchFilter(query.search, [
      "name",
      "slug",
      "description",
    ]);
    const where = buildWhereFilters(
      {
        parentId: query.parentId,
        isActive: query.isActive,
      },
      searchFilter
    ) as Prisma.CategoryWhereInput;

    const [items, total] = await Promise.all([
      categoryRepository.findMany(where, skip, limit),
      categoryRepository.count(where),
    ]);

    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async getTree(onlyActive = true): Promise<CategoryTreeNode[]> {
    const cacheKey = `${CACHE_PREFIX}tree:${onlyActive ? "active" : "all"}`;
    const cached = appCache.get<CategoryTreeNode[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const [categories, productLinks] = await Promise.all([
      categoryRepository.findAllOrdered(onlyActive ? { isActive: true } : {}),
      categoryRepository.findAllProductLinks(),
    ]);
    const tree = buildCategoryTree(categories);
    assignProductCounts(
      tree,
      productLinks.filter((l) => l.product.status === "ACTIVE")
    );
    // The admin panel also sees drafts and archived products
    if (!onlyActive) assignProductCounts(tree, productLinks, "totalProductCount");
    appCache.set(cacheKey, tree, CACHE_TTL_MS);
    return tree;
  },

  async getById(id: string) {
    const category = await categoryRepository.findById(id);
    if (!category) {
      throw new AppError(`Category "${id}" not found.`, 404, [
        { field: "id", message: "Category not found", code: "NOT_FOUND" },
      ]);
    }
    return category;
  },

  async getBySlugForCustomer(slug: string) {
    const cacheKey = `${CACHE_PREFIX}slug:${slug}`;
    const cached = appCache.get<{
      category: Category;
      breadcrumbs: CategoryBreadcrumb[];
      children: Category[];
    }>(cacheKey);
    if (cached) {
      return cached;
    }

    const category = await categoryRepository.findBySlug(slug);
    if (!category || !category.isActive) {
      throw new AppError(`Category "${slug}" not found.`, 404, [
        { field: "slug", message: "Category not found", code: "NOT_FOUND" },
      ]);
    }

    const [allActive, children] = await Promise.all([
      categoryRepository.findAllOrdered({ isActive: true }),
      categoryRepository.findChildren(category.id, true),
    ]);

    const breadcrumbs = buildAncestorBreadcrumbs(category, allActive);
    const result = { category, breadcrumbs, children };
    appCache.set(cacheKey, result, CACHE_TTL_MS);
    return result;
  },

  async getChildrenBySlug(slug: string) {
    const category = await categoryRepository.findBySlug(slug);
    if (!category || !category.isActive) {
      throw new AppError(`Category "${slug}" not found.`, 404, [
        { field: "slug", message: "Category not found", code: "NOT_FOUND" },
      ]);
    }
    return categoryRepository.findChildren(category.id, true);
  },

  async getProductsBySlug(
    slug: string,
    query: { page?: number; limit?: number; search?: string }
  ) {
    const category = await categoryRepository.findBySlug(slug);
    if (!category || !category.isActive) {
      throw new AppError(`Category "${slug}" not found.`, 404, [
        { field: "slug", message: "Category not found", code: "NOT_FOUND" },
      ]);
    }

    const allActive = await categoryRepository.findAllOrdered({ isActive: true });
    const categoryIds = collectDescendantIds(category.id, allActive);
    const { page, limit, skip } = parsePagination(query);
    const searchFilter = buildSearchFilter(query.search, [
      "name",
      "slug",
      "sku",
      "shortDescription",
    ]) as Prisma.ProductWhereInput | undefined;

    const [items, total] = await categoryRepository.findProductsByCategoryIds(
      categoryIds,
      searchFilter,
      skip,
      limit
    );

    return {
      category,
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async create(dto: CreateCategoryDTO) {
    const created = await withTransaction(async (tx) => {
      await assertUniqueSlug(tx, dto.slug);

      if (dto.parentId) {
        const parent = await categoryRepository.findParentLink(dto.parentId, tx);
        if (!parent) {
          throw new AppError(
            `Parent category "${dto.parentId}" not found.`,
            404,
            [{ field: "parentId", message: "Parent category not found", code: "NOT_FOUND" }]
          );
        }
      }

      return categoryRepository.create(
        {
          name: dto.name,
          slug: dto.slug,
          description: dto.description ?? null,
          image: dto.image ?? null,
          parentId: dto.parentId ?? null,
          isActive: dto.isActive ?? true,
          sortOrder: dto.sortOrder ?? 0,
          metaTitle: dto.metaTitle ?? null,
          metaDescription: dto.metaDescription ?? null,
          metaKeywords: dto.metaKeywords ?? null,
        },
        tx
      );
    });

    invalidateCategoryCache();
    return created;
  },

  async update(id: string, dto: UpdateCategoryDTO) {
    const updated = await withTransaction(async (tx) => {
      const existing = await categoryRepository.findParentLink(id, tx);
      if (!existing) {
        throw new AppError(`Category "${id}" not found.`, 404, [
          { field: "id", message: "Category not found", code: "NOT_FOUND" },
        ]);
      }

      if (dto.slug) {
        await assertUniqueSlug(tx, dto.slug, id);
      }

      if (dto.parentId !== undefined) {
        await assertNoCategoryCycle(tx, id, dto.parentId);
      }

      return categoryRepository.update(id, dto, tx);
    });

    invalidateCategoryCache();
    return updated;
  },

  async toggleStatus(id: string, isActive: boolean) {
    const updated = await withTransaction(async (tx) => {
      const existing = await categoryRepository.findParentLink(id, tx);
      if (!existing) {
        throw new AppError(`Category "${id}" not found.`, 404, [
          { field: "id", message: "Category not found", code: "NOT_FOUND" },
        ]);
      }

      return categoryRepository.update(id, { isActive }, tx);
    });

    invalidateCategoryCache();
    return updated;
  },

  async reorder(id: string, dto: ReorderCategoryDTO) {
    const updated = await withTransaction(async (tx) => {
      const existing = await categoryRepository.findParentLink(id, tx);
      if (!existing) {
        throw new AppError(`Category "${id}" not found.`, 404, [
          { field: "id", message: "Category not found", code: "NOT_FOUND" },
        ]);
      }

      if (dto.orderedSiblingIds && dto.orderedSiblingIds.length > 0) {
        await Promise.all(
          dto.orderedSiblingIds.map((siblingId, index) =>
            categoryRepository.update(siblingId, { sortOrder: index }, tx)
          )
        );
        return categoryRepository.findById(id, tx);
      }

      return categoryRepository.update(id, { sortOrder: dto.sortOrder }, tx);
    });

    invalidateCategoryCache();
    return updated;
  },

  async move(id: string, dto: MoveCategoryDTO) {
    const moved = await withTransaction(async (tx) => {
      const existing = await categoryRepository.findParentLink(id, tx);
      if (!existing) {
        throw new AppError(`Category "${id}" not found.`, 404, [
          { field: "id", message: "Category not found", code: "NOT_FOUND" },
        ]);
      }

      await assertNoCategoryCycle(tx, id, dto.parentId);

      return categoryRepository.update(
        id,
        {
          parentId: dto.parentId,
          ...(dto.sortOrder !== undefined && { sortOrder: dto.sortOrder }),
        },
        tx
      );
    });

    invalidateCategoryCache();
    return moved;
  },

  async remove(id: string, reassignTo?: string) {
    const deleted = await withTransaction(async (tx) => {
      const existing = await categoryRepository.findParentLink(id, tx);
      if (!existing) {
        throw new AppError(`Category "${id}" not found.`, 404, [
          { field: "id", message: "Category not found", code: "NOT_FOUND" },
        ]);
      }

      const [childCount, productCount] = await Promise.all([
        categoryRepository.countChildren(id, tx),
        categoryRepository.countProducts(id, tx),
      ]);

      if (childCount > 0) {
        throw new AppError(
          "Cannot delete a category that still has child categories.",
          400,
          [{ field: "id", message: "Remove or move child categories first", code: "HAS_CHILDREN" }]
        );
      }

      if (productCount > 0) {
        if (!reassignTo) {
          throw new AppError(
            "Cannot delete a category that has assigned products unless you reassign them to another category.",
            400,
            [{ field: "id", message: "Reassign or remove products from this category first", code: "HAS_PRODUCTS" }]
          );
        }
        if (reassignTo === id) {
          throw new AppError("Cannot reassign products to the same category being deleted.", 400);
        }
        const target = await categoryRepository.findParentLink(reassignTo, tx);
        if (!target) {
          throw new AppError("Target category for reassignment not found.", 404);
        }

        const links = await tx.productCategory.findMany({
          where: { categoryId: id },
        });
        for (const link of links) {
          const existsInTarget = await tx.productCategory.findUnique({
            where: {
              productId_categoryId: {
                productId: link.productId,
                categoryId: reassignTo,
              },
            },
          });
          if (existsInTarget) {
            await tx.productCategory.delete({
              where: {
                productId_categoryId: {
                  productId: link.productId,
                  categoryId: id,
                },
              },
            });
          } else {
            await tx.productCategory.update({
              where: {
                productId_categoryId: {
                  productId: link.productId,
                  categoryId: id,
                },
              },
              data: { categoryId: reassignTo },
            });
          }
        }
      }

      return categoryRepository.delete(id, tx);
    });

    invalidateCategoryCache();
    return deleted;
  },
};
