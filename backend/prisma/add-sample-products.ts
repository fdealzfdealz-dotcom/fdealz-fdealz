/**
 * Adds only the three fdealz sample products to the database in DATABASE_URL
 * (for example the live Hostinger database). Unlike seed.ts it changes
 * nothing else: no settings, CMS pages, roles or other products.
 * A product that already exists (same slug) is skipped, so re-running is safe.
 *
 *   npm run products:add-samples
 *
 * Categories are found by slug. If the store uses other slugs, name them:
 *   CABLES_CATEGORY=wires-cables AUDIO_CATEGORY=connectors npm run products:add-samples
 */
import { PrismaClient } from "@prisma/client";
import {
  createProductOnce,
  db9SerialCable,
  stereoToMonoYCable,
  usbToXlrMicCable,
} from "./sampleProducts";

const prisma = new PrismaClient();

async function findCategory(envName: string, slugs: string[]) {
  const wanted = process.env[envName] ? [process.env[envName]!] : slugs;
  for (const slug of wanted) {
    const category = await prisma.category.findUnique({ where: { slug } });
    if (category) return category;
  }
  return null;
}

async function main() {
  const host = (process.env.DATABASE_URL ?? "").replace(/^.*@/, "").replace(/\/.*$/, "");
  console.log(`[samples] Database host: ${host || "(DATABASE_URL not set)"}`);

  const cables = await findCategory("CABLES_CATEGORY", ["cables", "wires-cables", "wires-and-cables"]);
  const audio = await findCategory("AUDIO_CATEGORY", ["audio-cables", "connectors", "audio-connectors"]);

  if (!cables || !audio) {
    const all = await prisma.category.findMany({
      select: { slug: true, name: true },
      orderBy: { name: "asc" },
    });
    console.error(
      `[samples] Category not found: ${!cables ? "cables (CABLES_CATEGORY)" : ""} ${!audio ? "audio (AUDIO_CATEGORY)" : ""}`.trim()
    );
    console.error("[samples] Categories in this database (slug: name):");
    for (const c of all) console.error(`  ${c.slug}: ${c.name}`);
    console.error("[samples] Nothing was changed. Re-run with CABLES_CATEGORY=<slug> AUDIO_CATEGORY=<slug>.");
    process.exitCode = 1;
    return;
  }

  // Create the brand only if missing; an existing one is left as it is
  const brand = await prisma.brand.upsert({
    where: { slug: "fdealz" },
    update: {},
    create: {
      name: "fdealz",
      slug: "fdealz",
      description: "Precision electrical & home theater audio connectors and accessories",
      isActive: true,
    },
  });

  const plan = [
    { product: stereoToMonoYCable, category: audio },
    { product: db9SerialCable, category: cables },
    { product: usbToXlrMicCable, category: audio },
  ];
  for (const { product, category } of plan) {
    const created = await createProductOnce(prisma, product, brand.id, category.id);
    console.log(
      `[samples] ${created ? "Added" : "Already exists, skipped"}: ${product.sku} -> ${category.name}`
    );
  }
}

main()
  .catch((error) => {
    console.error("[samples] Failed:", error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
