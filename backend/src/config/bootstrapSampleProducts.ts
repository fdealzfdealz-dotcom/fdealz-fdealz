import { prisma } from "./prisma";
import { addSampleProducts } from "./sampleProducts";

const MARKER_KEY = "sample_products_v1_added";

/**
 * Adds the three fdealz sample products once, at server startup. A marker
 * setting records that it ran, so a product later deleted in the admin panel
 * is not created again on the next restart. When the categories are missing
 * it adds nothing and tries again at the next start.
 */
export async function bootstrapSampleProducts(): Promise<void> {
  const marker = await prisma.storeSetting.findUnique({
    where: { key: MARKER_KEY },
  });
  if (marker) return;

  const result = await addSampleProducts(prisma);
  if (result.missing.length > 0) {
    console.warn(
      `[bootstrap] Sample products not added; category not found: ${result.missing.join(", ")}`
    );
    return;
  }

  await prisma.storeSetting.create({
    data: {
      key: MARKER_KEY,
      value: true,
      group: "system",
      description: "fdealz sample products already added; do not add them again",
    },
  });
  console.log(
    `[bootstrap] Sample products: ${result.added.length} added, ${result.skipped.length} already present`
  );
}
