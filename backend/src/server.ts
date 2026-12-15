import { createApp } from "./app";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { prisma } from "./config/prisma";

const app = createApp();

const SAMPLE_REVIEWS = [
  {
    email: "review+ramesh@fdealz.local",
    firstName: "Ramesh",
    lastName: "Kumar",
    rating: 5,
    title: "Solid build & clean finish",
    comment:
      "Works flawlessly with my audio setup. Tight fit, zero signal loss, and arrived quickly with a proper GST invoice.",
  },
  {
    email: "review+priya@fdealz.local",
    firstName: "Priya",
    lastName: "Sharma",
    rating: 5,
    title: "Genuine quality, worth the price",
    comment:
      "Using this for our workshop and studio wiring. Conductivity and insulation quality are reliable, and packaging was neat.",
  },
  {
    email: "review+karthik@fdealz.local",
    firstName: "Karthik",
    lastName: "Reddy",
    rating: 4,
    title: "Good industrial-grade component",
    comment:
      "Sturdy construction and accurate specs. Great value for electricians, contractors, and regular installation work.",
  },
];

async function ensureDummyReviews(): Promise<void> {
  const existingCount = await prisma.review.count();
  if (existingCount > 0) return;

  const products = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    orderBy: { createdAt: "asc" },
    take: 3,
    select: { id: true },
  });
  if (products.length === 0) return;

  for (let i = 0; i < SAMPLE_REVIEWS.length; i++) {
    const sample = SAMPLE_REVIEWS[i];
    const product = products[i % products.length];
    const reviewer = await prisma.user.upsert({
      where: { email: sample.email },
      update: {},
      create: {
        email: sample.email,
        passwordHash: "admin-seeded-review",
        firstName: sample.firstName,
        lastName: sample.lastName,
        isActive: false,
        emailVerified: true,
      },
      select: { id: true },
    });

    await prisma.review.upsert({
      where: {
        productId_userId: {
          productId: product.id,
          userId: reviewer.id,
        },
      },
      update: {},
      create: {
        productId: product.id,
        userId: reviewer.id,
        rating: sample.rating,
        title: sample.title,
        comment: sample.comment,
        isVerifiedPurchase: true,
        status: "APPROVED",
      },
    });
  }
  logger.info("Seeded 3 sample approved reviews into database");
}

async function ensureSchemaTables(): Promise<void> {
  try {
    await prisma.$executeRawUnsafe(`
      CREATE TABLE IF NOT EXISTS \`product_related\` (
        \`id\` VARCHAR(191) NOT NULL,
        \`product_id\` VARCHAR(191) NOT NULL,
        \`related_product_id\` VARCHAR(191) NOT NULL,
        \`sort_order\` INTEGER NOT NULL DEFAULT 0,
        \`created_at\` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        INDEX \`product_related_product_id_idx\`(\`product_id\`),
        INDEX \`product_related_related_product_id_idx\`(\`related_product_id\`),
        UNIQUE INDEX \`product_related_product_id_related_product_id_key\`(\`product_id\`, \`related_product_id\`),
        PRIMARY KEY (\`id\`)
      ) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci
    `);
    await ensureDummyReviews();
  } catch (err) {
    logger.warn({ err }, "Could not ensure startup schema/seed data");
  }
}

const server = app.listen(env.port, () => {
  logger.info(
    `Electrical Ecommerce API running at http://localhost:${env.port}${env.apiPrefix}`
  );
  void ensureSchemaTables();
});

async function shutdown(signal: string): Promise<void> {
  logger.info(`Received ${signal}, shutting down gracefully...`);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
}

process.on("SIGINT", () => {
  void shutdown("SIGINT");
});
process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});
