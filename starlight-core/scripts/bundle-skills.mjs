#!/usr/bin/env node
/**
 * Bundle each sibling Skill into a fully self-contained folder under `dist/skills/<skill>/`
 * by copying `starlight-core/` (excluding `tests/`) into `<skill>/assets/starlight-core/`.
 *
 * Compatible with Agent tools that import or copy only a single skill subdirectory.
 * Zero third-party dependencies (Node.js standard library only).
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CORE_DIR = path.resolve(__dirname, "..");
const REPO_ROOT = path.resolve(CORE_DIR, "..");

const SKILLS = ["starlight-story", "starlight-plugin-integrator"];

function copyDirFiltered(src, dest, skipNames = new Set()) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    if (skipNames.has(entry.name)) continue;
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDirFiltered(srcPath, destPath, skipNames);
    } else if (entry.isFile()) {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}

function parseOutDir(argv) {
  const idx = argv.indexOf("--out");
  if (idx >= 0 && argv[idx + 1]) return path.resolve(argv[idx + 1]);
  const eq = argv.find((a) => a.startsWith("--out="));
  if (eq) return path.resolve(eq.slice(6));
  return path.join(REPO_ROOT, "dist", "skills");
}

function main() {
  const outRoot = parseOutDir(process.argv.slice(2));
  fs.mkdirSync(outRoot, { recursive: true });

  const results = [];
  for (const skillName of SKILLS) {
    const srcSkill = path.join(REPO_ROOT, "skills", skillName);
    if (!fs.existsSync(srcSkill)) {
      throw new Error(`Skill directory not found: ${srcSkill}`);
    }
    const destSkill = path.join(outRoot, skillName);
    fs.rmSync(destSkill, { recursive: true, force: true });
    copyDirFiltered(srcSkill, destSkill, new Set(["node_modules", ".DS_Store"]));

    const destCore = path.join(destSkill, "assets", "starlight-core");
    copyDirFiltered(CORE_DIR, destCore, new Set(["tests", "node_modules", ".DS_Store"]));
    results.push(destSkill);
  }

  console.log(`[bundle-skills] Bundled ${results.length} standalone skills:`);
  for (const p of results) console.log(`  - ${p}`);
}

main();
