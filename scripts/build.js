const { execSync } = require("child_process");
const path = require("path");

function run(cmd, cwd) {
  console.log(`[build] Running "${cmd}" in ${cwd}`);
  execSync(cmd, { cwd, stdio: "inherit" });
}

const rootDir = __dirname;
const backendDir = path.join(rootDir, "..", "backend");
const frontendDir = path.join(rootDir, "..", "frontend");

run("npm install --include=dev", backendDir);
run("npx prisma generate", backendDir);
run("npm run build", backendDir);

run("npm install --include=dev", frontendDir);
run("npm run build", frontendDir);

console.log("[build] Backend and frontend builds completed.");
