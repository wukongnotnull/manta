#!/usr/bin/env node
import { copyFileSync, existsSync, readFileSync, mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(APP_ROOT, "src/data/realData.empty.ts");
const target = path.join(APP_ROOT, "src/data/realData.local.ts");
mkdirSync(path.join(APP_ROOT, ".cache"), { recursive: true });
const inventory = path.join(APP_ROOT, ".cache/capabilities.json");
if (!existsSync(inventory)) writeFileSync(inventory, "[]");

if (!existsSync(target)) {
  copyFileSync(source, target);
  console.log("data: created src/data/realData.local.ts from the empty snapshot");
} else if (!readFileSync(target, "utf8").includes("// real-data-schema: 3")) {
  copyFileSync(source, target);
  console.log("data: replaced stale src/data/realData.local.ts; run npm run sync-data to refresh real data");
}
