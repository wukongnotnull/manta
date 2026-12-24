import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const APP_ROOT = path.resolve(__dirname, "..");
const DEV_URL = process.env.ELECTRON_START_URL || "http://localhost:5173";

async function isReachable(url) {
  try {
    const res = await fetch(url);
    return res.ok;
  } catch {
    return false;
  }
}

async function waitForUrl(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isReachable(url)) return;
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`Timed out waiting for Vite dev server at ${url}`);
}

let viteProc = null;
if (!(await isReachable(DEV_URL))) {
  viteProc = spawn("npx", ["vite", "--port", "5173", "--strictPort"], {
    cwd: APP_ROOT,
    stdio: "inherit",
  });
  await waitForUrl(DEV_URL);
}

const electronProc = spawn("npx", ["electron", "."], {
  cwd: APP_ROOT,
  stdio: "inherit",
  env: {
    ...process.env,
    ELECTRON_START_URL: DEV_URL,
  },
});

const cleanup = () => {
  if (viteProc && !viteProc.killed) viteProc.kill("SIGTERM");
};

electronProc.on("exit", (code) => {
  cleanup();
  process.exit(code ?? 0);
});

process.on("SIGINT", () => {
  if (!electronProc.killed) electronProc.kill("SIGINT");
  cleanup();
  process.exit(0);
});
