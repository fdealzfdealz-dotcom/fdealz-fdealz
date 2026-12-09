const { spawn } = require("child_process");
const path = require("path");

const rootDir = __dirname;
const backendDir = path.join(rootDir, "backend");
const frontendDir = path.join(rootDir, "frontend");

const nodeBin = process.execPath;
const publicPort = String(process.env.PORT || 3000);
const backendPort = String(process.env.BACKEND_PORT || 5000);
const appMode = process.env.HOSTINGER_APP || "all";

const children = [];

function startBackend(port) {
  if (!process.env.DATABASE_URL) {
    console.warn(
      "[server] DATABASE_URL is not set; skipping backend startup. Configure DATABASE_URL in Hostinger environment variables to enable API routes."
    );
    return null;
  }

  let prismaBin;
  try {
    prismaBin = require.resolve("prisma/build/index.js", { paths: [backendDir] });
  } catch {
    prismaBin = null;
  }

  const launchBackendServer = () => {
    const child = spawn(nodeBin, ["dist/server.js"], {
      cwd: backendDir,
      stdio: "inherit",
      env: {
        ...process.env,
        PORT: port,
      },
    });

    child.on("exit", (code) => {
      console.error(`[server] Backend exited with code ${code}`);
    });

    children.push(child);
  };

  if (prismaBin) {
    const pushProc = spawn(nodeBin, [prismaBin, "db", "push", "--skip-generate"], {
      cwd: backendDir,
      stdio: "inherit",
      env: process.env,
    });

    pushProc.on("exit", (pushCode) => {
      if (pushCode !== 0) {
        console.warn(`[server] prisma db push exited with code ${pushCode}; starting backend anyway.`);
      }
      launchBackendServer();
    });
  } else {
    launchBackendServer();
  }

  return null;
}

function startFrontend(port) {
  const nextBin = path.join(frontendDir, "node_modules", "next", "dist", "bin", "next");
  const child = spawn(nodeBin, [nextBin, "start", "-p", port, "-H", "0.0.0.0"], {
    cwd: frontendDir,
    stdio: "inherit",
    env: {
      ...process.env,
      PORT: port,
      BACKEND_INTERNAL_URL: process.env.BACKEND_INTERNAL_URL || `http://127.0.0.1:${backendPort}`,
    },
  });

  child.on("exit", (code) => {
    console.error(`[server] Frontend exited with code ${code}`);
    process.exit(code ?? 1);
  });

  children.push(child);
  return child;
}

if (appMode === "backend") {
  startBackend(publicPort);
} else {
  if (appMode === "all") {
    startBackend(backendPort);
  }
  startFrontend(publicPort);
}

function shutdown(signal) {
  for (const child of children) {
    if (child && !child.killed) {
      child.kill(signal);
    }
  }
  process.exit(0);
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
