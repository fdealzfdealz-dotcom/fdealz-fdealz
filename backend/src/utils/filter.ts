/**
 * Builds a clean Prisma `where` object by omitting undefined values and
 * optionally merging a search filter.
 */
export function buildWhereFilters(
  filters: Record<string, unknown>,
  searchFilter?: Record<string, unknown>
): Record<string, unknown> {
  const where: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined) {
      where[key] = value;
    }
  }

  if (searchFilter) {
    Object.assign(where, searchFilter);
  }

  return where;
}
