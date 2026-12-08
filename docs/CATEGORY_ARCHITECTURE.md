# Recursive Category Architecture

## Database Model

Categories are stored in a single self-referencing `categories` table ([schema.prisma](../backend/prisma/schema.prisma)):

- `id` (UUID primary key)
- `parentId` (nullable UUID foreign key referencing `categories.id`, `onDelete: Restrict`)
- `name`, `slug` (unique), `description`, `image`
- `isActive` (boolean), `sortOrder` (integer)
- SEO fields: `metaTitle`, `metaDescription`, `metaKeywords`
- Timestamps: `createdAt`, `updatedAt`

No fixed level columns (`mainCategory`, `subCategory`, `subSubCategory`) are used, enabling unlimited nesting depth.

## Cycle & Integrity Prevention

In [categories.service.ts](../backend/src/modules/categories/categories.service.ts):
- **`assertNoCategoryCycle`**: When updating `parentId` or calling `move`, the service walks upward from the target `parentId` inside a Prisma transaction (`withTransaction`) and rejects any self-parenting or multi-hop descendant cycle with HTTP `400` (`CATEGORY_CYCLE`).
- **`assertUniqueSlug`**: Prevents duplicate slugs (`409 DUPLICATE_SLUG`).
- **Safe Delete**: `remove` verifies `countChildren === 0` (`HAS_CHILDREN`) and `countProducts === 0` (`HAS_PRODUCTS`) before deleting.

## Caching & Invalidation

- `GET /api/v1/categories/tree`, `GET /api/v1/admin/categories/tree`, and `GET /api/v1/categories/:slug` are cached in `appCache` ([cache.ts](../backend/src/utils/cache.ts)).
- Every admin mutation (`create`, `update`, `toggleStatus`, `reorder`, `move`, `remove`) invalidates all `categories:*` cache entries so customer navigation and admin tree stay synchronized.

## Recursive Frontend Components

- **Admin Tree:** [CategoryTreeNode.tsx](../frontend/src/components/categories/CategoryTreeNode.tsx) renders arbitrary depth recursively with expand/collapse, drag-and-drop reorder/move, add child, edit, toggle status, and delete.
- **Customer Navigation:** [DesktopMegaMenu.tsx](../frontend/src/components/navigation/DesktopMegaMenu.tsx), [MobileCategoryNav.tsx](../frontend/src/components/navigation/MobileCategoryNav.tsx), and [CategorySidebar.tsx](../frontend/src/components/categories/CategorySidebar.tsx) render directly from `GET /api/v1/categories/tree` with zero hardcoded category names.
- **Arbitrary-Depth URLs:** [page.tsx](../frontend/src/app/categories/[...slug]/page.tsx) handles `/categories/<l1>/<l2>/.../<ln>` at any depth, resolving the active slug, ancestor breadcrumbs, child subcategories, and descendant products.
