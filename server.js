const http = require("http");
const path = require("path");
const { spawn } = require("child_process");

const rootDir = __dirname;
const backendDir = path.join(rootDir, "backend");
const frontendDir = path.join(rootDir, "frontend");
const port = Number(process.env.PORT || 3000);

let apiApp = null;
let apiInitError = null;

function initBackend() {
  if (!process.env.DATABASE_URL) {
    apiInitError = "DATABASE_URL is not configured";
    console.warn("[server] DATABASE_URL is not set; /api routes disabled until configured.");
    return;
  }

  try {
    const { createApp } = require(path.join(backendDir, "dist", "app"));
    apiApp = createApp();
    console.log("[server] Express API initialized in-process.");
  } catch (err) {
    apiInitError = err && err.message ? err.message : "Failed to initialize backend API";
    console.error("[server] Failed to initialize Express API:", err);
  }

  // Sync MySQL schema in background without blocking HTTP port binding
  try {
    const prismaBin = require.resolve("prisma/build/index.js", { paths: [backendDir] });
    const pushProc = spawn(process.execPath, [prismaBin, "db", "push", "--skip-generate"], {
      cwd: backendDir,
      stdio: "inherit",
      env: process.env,
    });
    pushProc.on("exit", (code) => {
      if (code === 0) {
        try {
          const { bootstrapAdminUser, bootstrapInitialCatalog } = require(
            path.join(backendDir, "dist", "config", "bootstrapAdmin")
          );
          const { bootstrapSequences } = require(
            path.join(backendDir, "dist", "config", "bootstrapSequences")
          );
          // Order and customer numbers do not depend on the admin/catalog steps
          bootstrapSequences().catch((err) =>
            console.warn("[server] number sequences failed:", err?.message || err)
          );
          const { bootstrapSampleProducts, bootstrapNewProducts, bootstrapRelatedCategories } = require(
            path.join(backendDir, "dist", "config", "bootstrapSampleProducts")
          );
          const { bootstrapProductSkus } = require(
            path.join(backendDir, "dist", "config", "bootstrapProductSkus")
          );
          const { seedDummyTablesIfEmpty } = require(
            path.join(backendDir, "dist", "config", "seedDummyTables")
          );
          bootstrapAdminUser()
            .then(() => bootstrapInitialCatalog())
            // Runs once (a marker setting remembers it), after the categories exist
            .then(() => bootstrapSampleProducts())
            // After every startup product exists: SKUs in one FDZ-001 series
            .then(() => bootstrapProductSkus())
            // Takes the next FDZ number, so only once the counter is up to date
            .then(() => bootstrapNewProducts())
            // Every product also listed in its other related categories
            .then(() => bootstrapRelatedCategories())
            // Seed 30 Computer Hardware categories, 10 attributes, dummy table data & customer sync
            .then(() => seedDummyTablesIfEmpty())
            .catch((err) => console.warn("[server] startup bootstrap failed:", err?.message || err));
        } catch {
          // ignore if not built
        }
      }
    });
    pushProc.on("error", (err) => {
      console.warn("[server] prisma db push error:", err.message);
    });
  } catch {
    // prisma CLI optional at runtime
  }
}

async function start() {
  initBackend();

  const next = require(path.join(frontendDir, "node_modules", "next"));
  const nextApp = next({ dev: false, dir: frontendDir });
  const handle = nextApp.getRequestHandler();

  await nextApp.prepare();

  const server = http.createServer((req, res) => {
    const url = req.url || "/";
    if (url === "/api" || url.startsWith("/api/")) {
      if (apiApp) {
        return apiApp(req, res);
      }
      res.statusCode = 503;
      res.setHeader("Content-Type", "application/json");
      res.end(
        JSON.stringify({
          success: false,
          message: apiInitError || "Backend API is not available",
        })
      );
      return;
    }

    return handle(req, res);
  });

  server.listen(port, () => {
    console.log(`[server] Storefront + API listening on port ${port}`);
  });
}

start().catch((err) => {
  console.error("[server] Fatal startup error:", err);
  process.exit(1);
});
