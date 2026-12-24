#!/usr/bin/env node
import { copyFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const APP_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = path.join(APP_ROOT, "src/data/realData.empty.ts");
const target = path.join(APP_ROOT, "src/data/realData.local.ts");

if (!existsSync(target)) {
  copyFileSync(source, target);
  console.log("data: created src/data/realData.local.ts from the empty snapshot");
}
