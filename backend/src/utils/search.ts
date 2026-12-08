/**
 * Builds a Prisma case-insensitive OR search filter across the given fields.
 */
export function buildSearchFilter(
  search: string | undefined,
  fields: string[]
): Record<string, unknown> | undefined {
  const term = search?.trim();
  if (!term || fields.length === 0) {
    return undefined;
  }

  return {
    OR: fields.map((field) => ({
      [field]: {
        contains: term,
        mode: "insensitive",
      },
    })),
  };
}
