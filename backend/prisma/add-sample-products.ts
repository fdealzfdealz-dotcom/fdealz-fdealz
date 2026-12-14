/**
 * Adds only the three fdealz sample products to the database in DATABASE_URL.
 * Unlike seed.ts it changes nothing else: no settings, CMS pages, roles or
 * other products. A product that already exists (same slug) is skipped, so
 * re-running is safe. The live server also does this once at startup
 * (src/config/bootstrapSampleProducts.ts).
 *
 *   npm run products:add-samples
 *
 * Categories are found by slug. If the store uses other slugs, name them:
 *   CABLES_CATEGORY=wires-cables AUDIO_CATEGORY=connectors npm run products:add-samples
 */
import { PrismaClient } from "@prisma/client";
import { addSampleProducts } from "../src/config/sampleProducts";

const prisma = new PrismaClient();

async function main() {
  const host = (process.env.DATABASE_URL ?? "").replace(/^.*@/, "").replace(/\/.*$/, "");
  console.log(`[samples] Database host: ${host || "(DATABASE_URL not set)"}`);

  const result = await addSampleProducts(prisma, {
    cablesSlugs: process.env.CABLES_CATEGORY ? [process.env.CABLES_CATEGORY] : undefined,
    audioSlugs: process.env.AUDIO_CATEGORY ? [process.env.AUDIO_CATEGORY] : undefined,
  });

  if (result.missing.length > 0) {
    console.error(`[samples] Category not found: ${result.missing.join(", ")}`);
    console.error("[samples] Categories in this database (slug: name):");
    for (const c of result.availableCategories) console.error(`  ${c.slug}: ${c.name}`);
    console.error("[samples] Nothing was changed. Re-run with CABLES_CATEGORY=<slug> AUDIO_CATEGORY=<slug>.");
    process.exitCode = 1;
    return;
  }
  for (const sku of result.added) console.log(`[samples] Added: ${sku}`);
  for (const sku of result.skipped) console.log(`[samples] Already exists, skipped: ${sku}`);
}

main()
  .catch((error) => {
    console.error("[samples] Failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
