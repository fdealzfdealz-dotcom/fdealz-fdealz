import { createApp } from "./app";
import { env } from "./config/env";
import { logger } from "./config/logger";
import { prisma } from "./config/prisma";
import { seedDummyTablesIfEmpty } from "./config/seedDummyTables";

const app = createApp();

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
    await seedDummyTablesIfEmpty();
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
